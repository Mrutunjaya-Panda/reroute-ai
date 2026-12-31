import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { explicitConsent, afterAffirmative, excludesScheduleDate, interpretLocal, corroboratePreference } from '../ai/local.js';
import { resolveBrandConfig } from '../config/brand.js';
import { safeText } from '../browser/input.js';
import { languageRequest, selectInitialLanguage, switchLanguage } from './language.js';
import { renderTemplate } from './templates.js';
import { STATES, applyCorrection, createInitialState, transitionState, reviseAddress, groundedAddress } from './state.js';
import { mergeSchedule, resolveReattemptChoice } from '../policies/reattempt.js';
import { normalizeAddressIntent, validateAddressDraft } from '../policies/address.js';
import { addressCandidates, binding } from '../policies/addressExtract.js';
import { evaluateCodPrepaid, prepaidOffer } from '../policies/cod.js';
import { evaluateRefusal } from '../policies/refusal.js';
import { buildStopDecision, isStopCommand } from '../policies/stop.js';
import { assertSafeReply, classifySafetyInput } from '../policies/safety.js';

const scheduling = reason => ['CUSTOMER_NOT_REACHABLE','FUTURE_DELIVERY_REQUESTED'].includes(reason);

// Only a complete local preference is eligible. No free-form addresses,
// provider-authored fields or model assertions of consent enter this path.
async function preferenceHint(nlu,state,text,signal,budget){
  const fallback={intent:'CLARIFY'};
  const target=state.reason==='CUSTOMER_REFUSED'?'CANCEL_ORDER':'PREPAID';
  const supported=corroboratePreference(state.reason,text,target);
  if(supported.intent!==target || !nlu || state.mode==='official' || budget<=0 || signal?.aborted)return fallback;
  const controller=new AbortController();
  const abort=()=>controller.abort();
  signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,Math.min(3000,budget));
  try {
    const result=await Promise.race([
      new Promise(resolve=>controller.signal.addEventListener('abort',()=>resolve(null),{once:true})),
      nlu.interpret({text,reason:state.reason,language:state.language,mode:state.mode,
        allowedIntents:[target,'CLARIFY'],signal:controller.signal}),
    ]);
    const d=result?.decision;
    if(controller.signal.aborted || result?.route!=='gemini' || d?.intent!==target ||
       Object.keys(d).some(k=>k!=='intent' && k!=='confidence' && d[k]!=null) ||
       (d.confidence!=null && (!Number.isFinite(d.confidence)||d.confidence<0||d.confidence>1)))return fallback;
    return supported;
  }catch{return fallback;}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}

// Independent of the dispatch version shared with pre-grounding rows.
const grounding = 'scoped-local-v1';
function proposal(state,revision,version,pin=null) {
  return {grounding,revision,version,stateVersion:state.version,awb:state.context.awb,reason:state.reason,
    ...(state.addressSources?{sources:structuredClone(state.addressSources)}:{}),
    payload:structuredClone(state.pendingAction),pin:pin ? {pincode:pin.pincode,valid:pin.valid,serviceable:pin.serviceable} : null};
}

function validProposal(state, seq, version, now, permits) {
  const p = state.proposal, a = state.pendingAction;
  if (!a || p?.grounding !== grounding || p.revision !== seq || p.version !== version || p.stateVersion !== state.version ||
      p.awb !== state.context.awb || p.reason !== state.reason || !equal(a,p.payload)) return false;
  if (a.operation === 'reattempt') return permits('REATTEMPT') && scheduling(state.reason) && equal(state.scheduleEvidence,state.captured) &&
    equal(state.captured,{date:a.date,slot:a.slot}) && resolveReattemptChoice({dateInput:a.date,slotInput:a.slot,now}).valid;
  if (a.operation === 'payment-mode') return permits('PREPAID') && state.reason === 'COD_NOT_READY' &&
    equal(a,evaluateCodPrepaid({eligible:state.context.paymentMode==='COD',confirmed:true}).intent);
  if (a.operation === 'rto') return permits('RTO') && state.reason === 'CUSTOMER_REFUSED' &&
    equal(a,evaluateRefusal({firm:state.captured.firm===true,confirmed:true}).intent);
  if (a.action !== 'UPDATE_ADDRESS' || state.reason !== 'ADDRESS_ISSUE' || !permits(a.action)) return false;
  const draftResult = validateAddressDraft({...state.captured,existingCity:state.context.city});
  return groundedAddress(state,seq) && equal(p.sources,state.addressSources) && draftResult.valid && equal(state.captured,draftResult.draft) &&
    equal(a,normalizeAddressIntent({draftResult,evidence:p.pin,confirmed:true}).intent);
}

export function createOrchestrator({
  conversations,
  contextLoader,
  lookupPin,
  nlu,
  prepare,
  dispatch,
  jobs = null,
  jobScope,
  conversationConfig = { reminderDelayMs: 600000, handoffDelayMs: 600000 },
  version = 1,
  now = Date.now,
  deadlineMs = 25000,
  deliverySink = null,
  observeTurn,
} = {}) {
  function safeReply(key, language, params = {}) {
    const rendered = renderTemplate(key, language, params);
    return assertSafeReply(rendered, language);
  }

  async function init(scope, { awb, ndrId = null, mode = 'sandbox', signal } = {}) {
    const repo = conversations.scoped(scope);
    const ctx = await contextLoader.load({ awb, ndrId, deadlineMs: now() + deadlineMs, signal });

    const existing = await repo.findActive({ awb: ctx.awb, ndrId: ctx.ndrId });
    if (existing) {
      return {
        conversationId: existing.conversationId,
        reused: true,
        messages: [],
      };
    }

    const langChoice = selectInitialLanguage({ preferred: ctx.preferredLanguage });
    const brand = resolveBrandConfig(ctx.brand);
    if (!brand.allowedLanguages.includes(langChoice.language)) langChoice.language = brand.defaultFallbackLanguage;
    const state = createInitialState({
      reason: ctx.reasonCode,
      language: langChoice.language,
      requiresLanguageChoice: langChoice.requiresChoice,
    });
    state.context = ctx;
    state.mode = mode;

    const { conversationId } = await repo.create({
      awb: ctx.awb,
      ndrId: ctx.ndrId,
      state,
    });

    if (ctx.optedOut) {
      await repo.markSuppressed(conversationId, true);
      return { conversationId, reused: false, messages: [] };
    }

    const messages = [];
    const offer = !langChoice.requiresChoice && ctx.reasonCode==='COD_NOT_READY' &&
      prepaidOffer(ctx,brand.allowedActions.includes('PREPAID'));
    if (langChoice.requiresChoice) {
      messages.push(safeReply('language_choice', langChoice.language));
    } else if (offer) {
      messages.push(safeReply('confirm_prepaid',langChoice.language));
    } else {
      messages.push(safeReply(`greeting_${ctx.reasonCode}`, langChoice.language));
    }

    for (const text of messages) {
      if (await repo.appendMessage(conversationId, { role: 'assistant', text, at: now() }) === false) throw Error('Publication fenced');
    }

    if (offer) {
      const proposed = transitionState(state,STATES.CONFIRMATION,{trusted:true,patch:{pendingAction:offer}});
      proposed.proposal = proposal(proposed,1,version);
      await repo.saveState(conversationId,proposed,0);
      observeTurn?.({opening:true,proposed:structuredClone(proposed.proposal)});
    }
    if (jobScope && repo.stage) repo.stage(session=>scheduleSilenceReminder(scope,conversationId,session));
    else if (jobScope) await scheduleSilenceReminder(scope, conversationId);
    return { conversationId, reused: false, messages };
  }

  async function turn(scope, { conversationId, text = '', requestId, addressDraft = null, serviceabilityEvidence = null, signal } = {}) {
    const base = conversations.scoped(scope);
    const owner = randomUUID();
    const received = now();
    const end = received + deadlineMs;
    const stop = isStopCommand(afterAffirmative(text));
    const event = {consent:false};
    const repo = { ...base,
      saveState: (id, state, seq) => base.saveState(id, state, seq, owner),
      appendMessage: async (id, msg, opts) => {
        const saved = await base.appendMessage(id, msg, { owner, ...opts });
        if (saved === false) throw Error('Publication fenced');
      } };
    const acquired = await repo.acquireTurn(conversationId, owner, deadlineMs, stop);
    if (!acquired) {
      if (stop && (await repo.load(conversationId))?.suppressed) return {conversationId,messages:[]};
      throw new Error('Conversation turn busy');
    }

    try {
      const loaded = await repo.load(conversationId);
      if (!loaded) throw new Error('Conversation not found');
      if (!stop && base.initialSeq != null && base.initialSeq !== loaded.stateSeq) return {conversationId,messages:[]};

      let state = loaded.state;
      // Partial schedules can outlive a proposal. Never upgrade an unproven
      // date/slot into a current proposal by merging a single new field.
      if (scheduling(state.reason) && (!equal(state.scheduleEvidence,state.captured) ||
          (state.proposal && state.proposal.grounding !== grounding))) {
        state = {...state,captured:{},scheduleEvidence:null};
      }
      const brand = resolveBrandConfig(state.context?.brand);
      if (!brand.allowedLanguages.includes(state.language)) state = {...state,language:brand.defaultFallbackLanguage};
      const permits = action => brand.allowedActions.includes(action);
      let stateSeq = loaded.stateSeq;
      const pendingRto = state.step === STATES.CONFIRMATION && state.pendingAction?.operation === 'rto' &&
        !loaded.suppressed && !state.suppressed && !loaded.takeover && !state.takeover && !state.confirmed &&
        validProposal(state,stateSeq,version,now,permits);
      const consent = !addressDraft && explicitConsent(text,pendingRto);
      event.consent = consent;
      async function commitApproval(confirmationId,intent) {
        if (prepare) return repo.approve(conversationId,state,stateSeq,owner,(link,session)=>
          prepare({awb:state.context.awb,confirmationId,version,intent,link,session}),repo.flush);
        const seq=await repo.saveState(conversationId,state,stateSeq);
        if (stop) await repo.markSuppressed(conversationId,true);
        return seq;
      }
      if (observeTurn) {
        event.revision = stateSeq;
        event.stopped = !!(loaded.suppressed || state.suppressed);
        event.before = structuredClone(state.proposal);
        event.permitted = !loaded.takeover && !state.takeover && !state.confirmed && state.step === STATES.CONFIRMATION &&
          validProposal(state,stateSeq,version,now,permits);
      }

      await repo.appendMessage(conversationId, { role: 'customer', text, at: now() }, { requestId });

      if (loaded.suppressed || state.suppressed || (!stop && (loaded.takeover || state.takeover || state.confirmed))) {
        return { conversationId, messages: [] };
      }

      const invalidated = state.step === STATES.CONFIRMATION && !consent && !stop;
      const replacing = invalidated && validProposal(state,stateSeq,version,now,permits) && state.proposal.payload;
      if (invalidated) {
        event.invalidated = true;
        state = applyCorrection(state, {});
        stateSeq = await repo.saveState(conversationId,state,stateSeq);
      }
      async function publishProposal(msg) {
        state.clarifications=0;
        event.draft = state.captured;
        state.proposal = proposal(state,stateSeq+1,version,serviceabilityEvidence);
        await repo.appendMessage(conversationId,{role:'assistant',text:msg,at:now()});
        await repo.saveState(conversationId,state,stateSeq);
        if (observeTurn) event.proposed = structuredClone(state.proposal);
        return {conversationId,messages:[msg]};
      }
      if (jobs?.cancelByRef) {
        await jobs.cancelByRef(jobScope ?? scope, conversationId, ['reminder', 'handoff']);
      }

      // 1. Deterministic STOP override
      if (stop) {
        event.intent = 'OPT_OUT';
        const stopDecision = buildStopDecision({ alreadySuppressed: state.suppressed });
        state = transitionState(state, STATES.OPT_OUT, { trusted: true, patch:{pendingAction:null,proposal:null} });
        const confirmationId = `optout:${conversationId}:${version}`;
        stateSeq = await commitApproval(confirmationId,stopDecision.intent);
        event.suppressed = true;

        if (dispatch) {
          const result = await dispatch({
            execution:state.execution,
            scope,
            conversationId,
            confirmationId,
            version,
            intent: stopDecision.intent,
            awb: state.context.awb, deadlineMs: end,
            signal,
          });
          if (result?.status === 'verified') event.verified = 'opt-out';
        }

        const messages = !loaded.takeover && stopDecision.ack ? [safeReply('stop_ack', state.language)] : [];
        for (const msg of messages) {
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() }, { ack: true });
        }
        return { conversationId, messages };
      }

      if (state.step===STATES.HANDOFF && (state.handoffTriggered || state.captured.refusalExit)) return {conversationId,messages:[]};
      // 2. Safety check (abuse / off-topic)
      const safety = classifySafetyInput(text);
      if (!safety.safe) {
        event.policy = {abuse:'close_politely',benefit:'no_promise',off_topic:'redirect'}[safety.category];
        event.reason = safety.category;
        const replyKey = {abuse:'abuse_exit',benefit:'no_promise',off_topic:'off_topic_redirect'}[safety.category];
        if (safety.category === 'abuse') {
          state = transitionState(state, STATES.HANDOFF, { trusted: true, patch: { handoffTriggered: true } });
          await repo.saveState(conversationId, state, stateSeq);
        }
        const msg = safeReply(replyKey, state.language);
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg] };
      }

      // 3. NLU interpretation
      const privateAddress = state.reason === 'ADDRESS_ISSUE';
      const stages=observeTurn && privateAddress ? (event.addressStages={}) : null;
      async function checkAddressPin(pin){
        if(!lookupPin)return null;
        if(stages)stages.attempt=true;
        let result;
        try { result=await lookupPin(pin,{deadlineMs:end,signal}); } catch { result=null; }
        if(stages){
          stages.failed=!result || result.pincode!==pin || !(result.valid===false ||
            result.valid===true && typeof result.serviceable==='boolean');
          stages.rejected=!stages.failed && (result.valid===false || result.serviceable===false);
        }
        return result;
      }
      const request = languageRequest(text);
      const local=interpretLocal({text,reason:state.reason,pendingRto});
      let decision=local.decision??{intent:'CLARIFY'};
      // Accept short codes as corrections to a language choice, not greetings.
      if (state.languageChoiceFollowup && /^(?:en|hi|ta)$/i.test(text.trim())) {
        decision = {intent:'SWITCH_LANGUAGE',language:text.trim().toLowerCase()};
      } else if(!local.handled && !privateAddress && !request.conflict && !addressDraft &&
         (state.reason==='CUSTOMER_REFUSED' && permits('RTO') || state.reason==='COD_NOT_READY' &&
          prepaidOffer(state.context,permits('PREPAID')))){
        decision=await preferenceHint(nlu,state,text,signal,end-now());
      }
      if (state.languageChoiceFollowup) state = {...state,languageChoiceFollowup:false};
      // A standalone negative rejects the proposal, not a specific date or slot.
      if (replacing?.operation === 'reattempt' && decision.withdrawn && /^வேண்டாம்[.!]*$/u.test(request.remaining.trim())) {
        decision = {intent:'REJECT_OR_CORRECT'};
      }
      // A method name can renew a validated live offer, never confirm it.
      if (replacing?.operation === 'payment-mode' && /^(?:upi|gpay)[.!]*$/iu.test(text.trim())) {
        decision = {intent:'PREPAID'};
      }
      const structuredAddress = !!addressDraft;
      let candidates;
      if (privateAddress && !addressDraft && !consent && !request.conflict && decision.intent !== 'SWITCH_LANGUAGE') {
        const addressText = afterAffirmative(request.remaining);
        // The address greeting asks for a six-digit PIN alongside the other
        // fields. Only an isolated answer can use that initial context.
        const openingPin=state.step===STATES.GREETING && /^[\d०-९௦-௯]{6}$/u.test(text.trim());
        candidates=addressCandidates(addressText,openingPin?{...state,addressPrompt:'pin'}:state,stateSeq+1,
          stages ? (stages.extracted={}) : undefined);
        addressDraft=candidates?.edit;
        // A bare number can answer a PIN prompt, but is not a grounded edit
        // to an already complete proposal.
        if (!openingPin && state.addressPrompt!=='pin' && addressDraft?.pin && Object.keys(addressDraft).length===1 &&
            !/(?:\bpin|postal code|पिन|பின்|அஞ்சல்)/iu.test(addressText)) {
          addressDraft={pin:''};
          candidates={...candidates,edit:addressDraft,sources:{}};
        }
        serviceabilityEvidence = null;
      }
      event.intent = decision.intent;
      const latest=await repo.load(conversationId);
      if (!latest || latest.takeover || latest.suppressed || latest.state?.suppressed || latest.state?.takeover ||
          signal?.aborted || latest.stateSeq!==stateSeq) return { conversationId, messages: [] };
      if (decision.intent !== 'SWITCH_LANGUAGE') {
        const requested = switchLanguage({current:state.language,text,request,allowHint:!privateAddress || state.step===STATES.LANGUAGE_CHOICE});
        const language = brand.allowedLanguages.includes(requested) ? requested : brand.defaultFallbackLanguage;
        if (state.step === STATES.LANGUAGE_CHOICE || language !== state.language) {
          state = state.step === STATES.LANGUAGE_CHOICE
            ? transitionState(state, STATES.CAPTURE, {trusted:true, patch:{language}})
            : {...state,language};
          // Consent is bound to the existing proposal revision until dispatch.
          if (!state.pendingAction) stateSeq = await repo.saveState(conversationId,state,stateSeq);
        }
      }

      if (decision.intent === 'SWITCH_LANGUAGE' && decision.language) {
        const requested = switchLanguage({ current: state.language, explicit: decision.language });
        const nextLang = brand.allowedLanguages.includes(requested) ? requested : brand.defaultFallbackLanguage;
        const latin = language=>language==='en' || language==='hinglish';
        const sameScript = latin(state.language) && latin(nextLang);
        state = state.step === STATES.LANGUAGE_CHOICE
          ? transitionState(state, STATES.CAPTURE, { trusted: true, patch: { language: nextLang } })
          : { ...state, language: nextLang };
        const offer = state.reason==='COD_NOT_READY' && (replacing?.operation==='payment-mode' || loaded.state.step===STATES.LANGUAGE_CHOICE) &&
          prepaidOffer(state.context,permits('PREPAID'));
        if (offer) {
          state=transitionState(state,STATES.CONFIRMATION,{trusted:true,patch:{pendingAction:offer}});
          return await publishProposal(safeReply('confirm_prepaid',nextLang));
        }
        // Re-enter capture/validation, never restore the old proposal or PIN proof.
        // A Latin-to-Latin choice can leave both date and slot labels identical.
        // Retain the draft, but prompt for the slot again before offering it.
        if (sameScript && replacing?.operation==='reattempt') return await requestSchedule(state.captured);
        if (scheduling(state.reason) && (replacing?.operation==='reattempt' ||
            !!state.captured.date !== !!state.captured.slot)) {
          decision={intent:'RESCHEDULE'};
        } else if (privateAddress && (replacing?.action==='UPDATE_ADDRESS' ||
            (Object.keys(state.captured).length && !validateAddressDraft({...state.captured,existingCity:state.context.city}).valid))) {
          addressDraft ??= {};
        } else if (replacing?.operation==='rto' && state.captured.firm===true) {
          decision={intent:'CANCEL_ORDER'};
        } else {
          await repo.saveState(conversationId, {...state,languageChoiceFollowup:true}, stateSeq);
          const msg = safeReply(`greeting_${state.reason}`, nextLang);
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
          return { conversationId, messages: [msg] };
        }
      }

      async function requestSchedule(captured) {
        event.draft = captured;
        state = transitionState(state, STATES.CAPTURE, {trusted:true,patch:{captured,scheduleEvidence:{...captured}}});
        await repo.saveState(conversationId,state,stateSeq);
        const msg = safeReply(captured.date ? 'ask_slot' : 'ask_date',state.language);
        await repo.appendMessage(conversationId,{role:'assistant',text:msg,at:now()});
        return {conversationId,messages:[msg]};
      }

      // 4. Confirmation handling
      if (state.step === STATES.CONFIRMATION && consent && decision.intent === 'CONFIRM') {
        if (!validProposal(state,stateSeq,version,now,permits)) {
          event.invalidated = true;
          state = applyCorrection(state,{});
          if (scheduling(state.reason)) {
            const captured = mergeSchedule(state.captured,{},now);
            if (!captured.date || !captured.slot) return await requestSchedule(captured);
          }
          await repo.saveState(conversationId,state,stateSeq);
          return { conversationId, messages: [] };
        }
        if(privateAddress){
          const pin=state.pendingAction.pincode;
          const fresh=await checkAddressPin(pin);
          if(fresh?.pincode!==pin || fresh.valid!==true || fresh.serviceable!==true){
            state=applyCorrection(state,{pin:''});
            state.addressPrompt='pin';
            delete state.addressSources.pin;
            await repo.saveState(conversationId,state,stateSeq);
            const msg=safeReply('check_pin',state.language);
            if(stages)stages.clarified=true;
            await repo.appendMessage(conversationId,{role:'assistant',text:msg,at:now()});
            return {conversationId,messages:[msg]};
          }
        }
        const confirmationId = `confirm:${conversationId}:${state.pendingAction?.operation ?? 'action'}:${stateSeq}`;
        if (state.pendingAction.operation==='payment-mode') event.intent='PREPAID';
        event.approved = stateSeq;
        if(stages)stages.confirmed=true;
        state = transitionState(state, STATES.DISPATCH, { trusted: true, patch: { confirmed: true } });
        stateSeq = await commitApproval(confirmationId,state.pendingAction);

        const current = await repo.load(conversationId);
        if (current?.stateSeq !== stateSeq || current.takeover || current.suppressed || !equal(current.state,state))
          return {conversationId,messages:[]};
        const dispatchRes = await dispatch({
          execution:state.execution,
          scope,
          conversationId,
          confirmationId,
          version,
          intent: state.pendingAction,
          awb: state.context.awb, deadlineMs: end,
          signal,
        });

        const finalStep = dispatchRes?.status === 'verified' ? STATES.VERIFIED
          : dispatchRes?.status === 'pending' ? STATES.PENDING
            : dispatchRes?.status === 'uncertain' ? STATES.UNCERTAIN
              : STATES.FAILED;
        state = transitionState(state, finalStep, { trusted: true });
        await repo.saveState(conversationId, state, stateSeq);

        const statusKey = finalStep === STATES.VERIFIED ? 'status_verified'
          : finalStep === STATES.PENDING ? 'status_pending'
            : finalStep === STATES.UNCERTAIN ? 'status_uncertain'
              : 'status_failed';
        event.success = statusKey === 'status_verified';
        if (finalStep === STATES.VERIFIED) event.verified = state.pendingAction.operation ?? 'address';
        const msg = safeReply(statusKey, state.language);
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg], dispatch: dispatchRes };
      }

      if (invalidated && decision.intent === 'REJECT_OR_CORRECT' && !addressDraft) {
        const msg = safeReply('correction_ack', state.language);
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg] };
      }

      // 5. Reason-specific capture
      if (permits('UPDATE_ADDRESS') && state.reason === 'ADDRESS_ISSUE' && addressDraft) {
        event.intent = 'UPDATE_ADDRESS';
        state=reviseAddress(state,addressDraft,stateSeq+1,structuredAddress,candidates);
        const {captured}=state;
        if(stages){
          stages.residue=!!state.addressResidue;
          if(candidates){
            stages.retained={};
            for(const role of Object.keys(stages.extracted))
              stages.retained[role]=state.addressSources[role]?.revision===stateSeq+1;
          }
        }
        const draftRes = validateAddressDraft({ ...captured, existingCity: state.context?.city });
        event.draft = captured;
        async function askAddress(reason) {
          if(stages)stages.clarified=true;
          const addressPrompt=reason==='greeting_ADDRESS_ISSUE'?null:({missing_house:'house',missing_landmark:'landmark',missing_address_line:'addressLine'})[reason]
            ?? (reason.startsWith('city_')?'city':'pin');
          state = transitionState(state,STATES.CAPTURE,{trusted:true,patch:{captured,addressPrompt}});
          await repo.saveState(conversationId,state,stateSeq);
          const prompt = reason.startsWith('city_') ? 'ask_city' :
            reason==='pin_rejected' ? 'rejected_pin' :
            reason.startsWith('pin_') ? 'check_pin' : reason;
          const msg = safeReply(prompt, state.language);
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
          return { conversationId, messages: [msg] };
        }
        const pin = typeof captured.pin === 'string' ? captured.pin.trim() : '';
        if (!/^\d{6}$/.test(pin) || (!draftRes.valid && !('pin' in addressDraft))) {
          if ('pin' in addressDraft) event.pin='malformed';
          return await askAddress(draftRes.reason);
        }
        if (!structuredAddress && lookupPin) {
          serviceabilityEvidence = await checkAddressPin(pin);
        }
        event.pin = !serviceabilityEvidence ? 'unavailable' :
          serviceabilityEvidence.pincode !== pin || serviceabilityEvidence.valid !== true ? 'unknown' :
          serviceabilityEvidence.serviceable === true ? 'accepted' :
          serviceabilityEvidence.serviceable === false ? 'rejected' : 'unknown';
        if (event.pin !== 'accepted') return await askAddress(`pin_${event.pin}`);
        // A supported PIN can be checked independently, but unassigned place
        // text requires a restatement, not just confirmation of the city.
        if (state.addressResidue) return await askAddress(state.pendingProperty?'missing_house':'greeting_ADDRESS_ISSUE');
        if (!draftRes.valid) return await askAddress(draftRes.reason);
        const {house,addressLine,landmark,city}=draftRes.draft;
        const intentRes = normalizeAddressIntent({
          draftResult: draftRes,
          evidence: serviceabilityEvidence,
          confirmed: true,
        });
        event.draft = draftRes.draft;
        if (!intentRes.valid) return await askAddress(intentRes.reason);
        if(captured.city===undefined){
          const source={source:'shipment',revision:stateSeq+1,role:'city',destination:state.destination};
          state.addressSources.city={...source,binding:binding(city,source)};
        }
        if(!groundedAddress({...state,captured:draftRes.draft},stateSeq+1)){
          // Missing provenance is not a missing house. Ask for the actual
          // unsupported component, or a complete restatement for a bad set.
          const gaps={house:'missing_house',addressLine:'missing_address_line',landmark:'missing_landmark',city:'city_missing',pin:'invalid_pin'};
          const missing=Object.keys(gaps).find(key=>!state.addressSources[key]);
          return await askAddress(gaps[missing]??'greeting_ADDRESS_ISSUE');
        }
        // Never echo customer-provided words into the assistant transcript.
        const initial=value=>value.match(/^[\p{L}\d]/u)?.[0]??'';
        const summary = `${initial(house)}***, ${initial(addressLine)}***, ${initial(landmark)}***, ${initial(city)}*** · PIN ****${pin.slice(-2)} · #${stateSeq+1}`;
        const msg = safeReply('confirm_address', state.language, {summary});
        if (!msg.includes(summary)) return await askAddress('greeting_ADDRESS_ISSUE');
        state = transitionState(state, STATES.CONFIRMATION, {
          trusted: true,
          patch: { captured: draftRes.draft, pendingAction: intentRes.intent },
        });
        return await publishProposal(msg);
      }

      if (permits('REATTEMPT') && scheduling(state.reason) && decision.intent === 'RESCHEDULE') {
        const reattempt = mergeSchedule(state.captured,decision,()=>received);
        // Preserve an explicit exclusion separately from an omitted edit.
        if (decision.dateToken===null && !reattempt.date && excludesScheduleDate(request.remaining)) reattempt.date=null;
        if (!reattempt.date || !reattempt.slot) return await requestSchedule(reattempt);
        state = transitionState(state, STATES.CONFIRMATION, {
          trusted: true,
          patch: {
            captured: { date: reattempt.date, slot: reattempt.slot },
            scheduleEvidence: { date: reattempt.date, slot: reattempt.slot },
            pendingAction: { operation: 'reattempt', date: reattempt.date, slot: reattempt.slot },
          },
        });
        const msg = safeReply('confirm_repeat', state.language, {
          date: reattempt.date,
          slot: reattempt.slot,
        });
        return await publishProposal(msg);
      }

      if (state.reason === 'COD_NOT_READY' && decision.intent==='PREPAID') {
        const offer = prepaidOffer(state.context,permits('PREPAID'));
        if (offer) {
          state = transitionState(state, STATES.CONFIRMATION, {
            trusted: true,
            patch: { pendingAction: offer },
          });
          const msg = safeReply('confirm_prepaid', state.language);
          return await publishProposal(msg);
        }
      }

      if (permits('RTO') && state.reason === 'CUSTOMER_REFUSED') {
        // A bare cancel may refer to the conversation, even when NLU predicts an order cancellation.
        const firm = decision.intent === 'CANCEL_ORDER' && !/^cancel[.!?।]*$/iu.test(text.trim());
        const refRes = evaluateRefusal({
          firm,
          confirmed: false,
          clarificationCount: state.captured.clarificationCount ?? 0,
        });
        if (refRes.action === 'confirm_rto') {
          state = transitionState(state, STATES.CONFIRMATION, {
            trusted: true,
            patch: { captured:{...state.captured,firm:true}, pendingAction: { operation: 'rto', reasonCode: 'CUSTOMER_REFUSED' } },
          });
          const msg = safeReply('confirm_return', state.language);
          return await publishProposal(msg);
        }
        const exit = refRes.action==='handoff';
        state=transitionState(state,exit ? STATES.HANDOFF : STATES.CAPTURE,{trusted:true,
          patch:{handoffTriggered:exit,captured:{clarificationCount:1,refusalExit:exit}}});
        await repo.saveState(conversationId,state,stateSeq);
        const msg=safeReply(exit ? 'refusal_exit' : 'greeting_CUSTOMER_REFUSED',state.language);
        await repo.appendMessage(conversationId,{role:'assistant',text:msg,at:now()});
        return {conversationId,messages:[msg]};
      }

      // Persist the clarification bound across restarts. Do not count
      // targeted questions collecting missing fields as inference failures.
      const clarifications=(state.clarifications??0)+1;
      const exit=clarifications>=3;
      state=exit?transitionState(state,STATES.HANDOFF,{trusted:true,patch:{handoffTriggered:true,clarifications}})
        : {...state,clarifications};
      await repo.saveState(conversationId,state,stateSeq);
      const msg = safeReply(exit?'handoff':'clarification', state.language);
      await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
      return { conversationId, messages: [msg] };
    } catch (error) {
      if (error.message === 'Publication fenced' || (await repo.load(conversationId))?.takeover && !isStopCommand(text)) {
        return { conversationId, messages: [] };
      }
      throw error;
    } finally {
      await repo.releaseTurn(conversationId, owner);
      observeTurn?.(event);
    }
  }

  async function scheduleSilenceReminder(scope, conversationId, session) {
    if (!jobs?.enqueue) return false;
    const repo = conversations.scoped(scope);
    const loaded = !session && await repo.load(conversationId);
    if (!session && (!loaded || loaded.suppressed || loaded.takeover || loaded.state.reminderSent || loaded.state.confirmed)) {
      return false;
    }
    const dueAt = new Date(now() + conversationConfig.reminderDelayMs);
    if (jobScope) await jobs.enqueue(jobScope, { jobType: 'handoff', deduplicationKey: `handoff:${conversationId}`,
      payload: { ref: conversationId }, dueAt: new Date(+dueAt + conversationConfig.handoffDelayMs) }, {session});
    return jobs.enqueue(jobScope ?? scope, {
      jobType: 'reminder',
      deduplicationKey: `rem:${conversationId}`,
      payload: { ref: conversationId },
      dueAt,
    }, {session});
  }

  async function handleReminderJob(scope, job, { guard } = {}) {
    const conversationId = job?.payload?.ref;
    const repo = conversations.scoped(scope);
    const loaded = await repo.load(conversationId);
    if (!loaded || loaded.suppressed || loaded.takeover || loaded.state.reminderSent || loaded.state.confirmed) {
      return { action: 'complete' };
    }
    const msg = safeReply('reminder', loaded.state.language);
    if (+job.dueAt + conversationConfig.handoffDelayMs <= now()) return { action: 'complete' };
    if (!await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() }, { guard, reminder: true })) return { action: 'complete' };
    if (deliverySink) await deliverySink({ conversationId, type: 'reminder', text: msg });

    return { action: 'complete' };
  }

  async function handleHandoffJob(scope, job, { guard }) {
    await conversations.scoped(scope).markTakeover(job.payload.ref, true, { guard,
      cancel: session => jobs.cancelByRef(jobScope, job.payload.ref, ['reminder'], session) });
    return { action: 'complete' };
  }

  async function takeover(scope, conversationId, { operatorId } = {}) {
    const repo = conversations.scoped(scope);
    const loaded = await repo.load(conversationId);
    if (!loaded) throw new Error('Conversation not found');
    if (jobScope && !operatorId) throw Error('Operator required');
    if (!await repo.markTakeover(conversationId, true, { operatorId,
      cancel: session => jobs?.cancelByRef(jobScope ?? scope, conversationId, ['reminder', 'handoff'], session) }) &&
      loaded.operatorId !== operatorId) throw Error('Owner conflict');
    return { conversationId, takeover: true };
  }

  async function reply(scope, conversationId, { operatorId, requestId, text }) {
    if (!safeText(text) || !classifySafetyInput(text).safe) return false;
    return conversations.scoped(scope).appendMessage(conversationId, { role: 'operator', text, at: now() }, { operatorId, requestId });
  }

  return Object.freeze({
    init,
    turn,
    scheduleSilenceReminder,
    handleReminderJob,
    handleHandoffJob, reply,
    takeover,
  });
}
