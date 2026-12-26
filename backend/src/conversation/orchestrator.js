import { randomUUID } from 'node:crypto';
import { resolveBrandConfig } from '../config/brand.js';
import { safeText } from '../browser/input.js';
import { selectInitialLanguage, switchLanguage } from './language.js';
import { renderTemplate } from './templates.js';
import { STATES, applyCorrection, createInitialState, transitionState } from './state.js';
import { resolveReattemptChoice } from '../policies/reattempt.js';
import { normalizeAddressIntent, validateAddressDraft } from '../policies/address.js';
import { evaluateCodPrepaid } from '../policies/cod.js';
import { evaluateRefusal } from '../policies/refusal.js';
import { buildStopDecision, isStopCommand } from '../policies/stop.js';
import { assertSafeReply, classifySafetyInput } from '../policies/safety.js';

export function createOrchestrator({
  conversations,
  contextLoader,
  nlu,
  dispatch,
  jobs = null,
  jobScope,
  conversationConfig = { reminderDelayMs: 600000, handoffDelayMs: 600000 },
  version = 1,
  now = Date.now,
  deadlineMs = 25000,
  deliverySink = null,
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
    if (langChoice.requiresChoice) {
      messages.push(safeReply('language_choice', langChoice.language));
    } else {
      messages.push(safeReply(`greeting_${ctx.reasonCode}`, langChoice.language));
    }

    for (const text of messages) {
      await repo.appendMessage(conversationId, { role: 'assistant', text, at: now() });
    }

    if (jobScope) await scheduleSilenceReminder(scope, conversationId);
    return { conversationId, reused: false, messages };
  }

  async function turn(scope, { conversationId, text = '', requestId, addressDraft = null, serviceabilityEvidence = null, signal } = {}) {
    const base = conversations.scoped(scope);
    const owner = randomUUID();
    const end = now() + deadlineMs;
    const repo = { ...base,
      saveState: (id, state, seq) => base.saveState(id, state, seq, owner),
      appendMessage: async (id, msg, opts) => {
        const saved = await base.appendMessage(id, msg, { owner, ...opts });
        if (saved === false) throw Error('Publication fenced');
      } };
    const acquired = await repo.acquireTurn(conversationId, owner, deadlineMs);
    if (!acquired) {
      throw new Error('Conversation turn busy');
    }

    try {
      const loaded = await repo.load(conversationId);
      if (!loaded) throw new Error('Conversation not found');

      let state = loaded.state;
      const brand = resolveBrandConfig(state.context?.brand);
      const permits = action => brand.allowedActions.includes(action);
      let stateSeq = loaded.stateSeq;

      await repo.appendMessage(conversationId, { role: 'customer', text, at: now() }, { requestId });

      if (loaded.suppressed || state.suppressed || (!isStopCommand(text) && (loaded.takeover || state.takeover || state.confirmed))) {
        return { conversationId, messages: [] };
      }

      if (jobs?.cancelByRef) {
        await jobs.cancelByRef(jobScope ?? scope, conversationId, ['reminder', 'handoff']);
      }

      // 1. Deterministic STOP override
      if (isStopCommand(text)) {
        const stopDecision = buildStopDecision({ alreadySuppressed: state.suppressed });
        state = transitionState(state, STATES.OPT_OUT, { trusted: true });
        stateSeq = await repo.saveState(conversationId, state, stateSeq);
        await repo.markSuppressed(conversationId, true);

        const confirmationId = `optout:${conversationId}:${version}`;
        if (dispatch) {
          await dispatch({
            scope,
            conversationId,
            confirmationId,
            version,
            intent: stopDecision.intent,
            awb: state.context.awb, deadlineMs: end,
            signal,
          });
        }

        const messages = !loaded.takeover && stopDecision.ack ? [safeReply('stop_ack', state.language)] : [];
        for (const msg of messages) {
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() }, { ack: true });
        }
        return { conversationId, messages };
      }

      // 2. Safety check (abuse / off-topic)
      const safety = classifySafetyInput(text);
      if (!safety.safe) {
        const replyKey = safety.category === 'abuse' ? 'abuse_exit' : 'off_topic_redirect';
        if (safety.category === 'abuse') {
          state = transitionState(state, STATES.HANDOFF, { trusted: true, patch: { handoffTriggered: true } });
          await repo.saveState(conversationId, state, stateSeq);
        }
        const msg = safeReply(replyKey, state.language);
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg] };
      }

      // 3. NLU interpretation
      const nluRes = await nlu.interpret({
        text,
        reason: state.reason,
        language: state.language,
        mode: state.mode ?? 'sandbox',
        signal,
      });
      const decision = nluRes.decision;
      if ((await repo.load(conversationId))?.takeover) return { conversationId, messages: [] };
      if (state.step === STATES.LANGUAGE_CHOICE && decision.intent !== 'SWITCH_LANGUAGE') {
        state = transitionState(state, STATES.CAPTURE, { trusted: true });
      }

      if (decision.intent === 'SWITCH_LANGUAGE' && decision.language) {
        const requested = switchLanguage({ current: state.language, explicit: decision.language });
        const nextLang = brand.allowedLanguages.includes(requested) ? requested : brand.defaultFallbackLanguage;
        state = state.step === STATES.LANGUAGE_CHOICE
          ? transitionState(state, STATES.CAPTURE, { trusted: true, patch: { language: nextLang } })
          : { ...state, language: nextLang };
        await repo.saveState(conversationId, state, stateSeq);
        const msg = safeReply(`greeting_${state.reason}`, nextLang);
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg] };
      }

      // 4. Confirmation handling
      if (state.step === STATES.CONFIRMATION && decision.intent === 'CONFIRM') {
        const pending = state.pendingAction;
        const action = { reattempt: 'REATTEMPT', rto: 'RTO', 'payment-mode': 'PREPAID', address: 'UPDATE_ADDRESS' }[pending?.operation] ?? pending?.action;
        if (!permits(action)) return { conversationId, messages: [] };
        const confirmationId = `confirm:${conversationId}:${state.pendingAction?.operation ?? 'action'}:${stateSeq}`;
        state = transitionState(state, STATES.DISPATCH, { trusted: true, patch: { confirmed: true } });
        stateSeq = await repo.saveState(conversationId, state, stateSeq);

        const dispatchRes = await dispatch({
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
        const msg = safeReply(statusKey, state.language);
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg], dispatch: dispatchRes };
      }

      if (state.step === STATES.CONFIRMATION && decision.intent === 'REJECT_OR_CORRECT') {
        state = applyCorrection(state, {});
        await repo.saveState(conversationId, state, stateSeq);
        const msg = safeReply('correction_ack', state.language);
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg] };
      }

      // 5. Reason-specific capture
      if (permits('UPDATE_ADDRESS') && state.reason === 'ADDRESS_ISSUE' && addressDraft) {
        const draftRes = validateAddressDraft({ ...addressDraft, existingCity: state.context?.city });
        if (!draftRes.valid) {
          const msg = safeReply('invalid_input', state.language, { reason: draftRes.reason });
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
          return { conversationId, messages: [msg] };
        }
        const intentRes = normalizeAddressIntent({
          draftResult: draftRes,
          evidence: serviceabilityEvidence,
          confirmed: true,
        });
        if (!intentRes.valid) {
          const msg = safeReply('invalid_input', state.language, { reason: intentRes.reason });
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
          return { conversationId, messages: [msg] };
        }
        state = transitionState(state, STATES.CONFIRMATION, {
          trusted: true,
          patch: { captured: draftRes.draft, pendingAction: intentRes.intent },
        });
        await repo.saveState(conversationId, state, stateSeq);
        const msg = safeReply('confirm_summary', state.language, {
          summary: `${draftRes.draft.city} ${draftRes.draft.pin}`,
        });
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg] };
      }

      if (permits('REATTEMPT') && decision.intent === 'RESCHEDULE' && (decision.dateToken || decision.date) && decision.slot) {
        const reattempt = resolveReattemptChoice({
          dateInput: decision.date ?? decision.dateToken,
          slotInput: decision.slot,
          now,
        });
        if (!reattempt.valid) {
          const msg = safeReply('invalid_input', state.language, { reason: reattempt.reason });
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
          return { conversationId, messages: [msg] };
        }
        state = transitionState(state, STATES.CONFIRMATION, {
          trusted: true,
          patch: {
            captured: { date: reattempt.date, slot: reattempt.slot },
            pendingAction: { operation: 'reattempt', date: reattempt.date, slot: reattempt.slot },
          },
        });
        await repo.saveState(conversationId, state, stateSeq);
        const msg = safeReply('confirm_repeat', state.language, {
          date: reattempt.date,
          slot: reattempt.slot,
        });
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg] };
      }

      if (permits('PREPAID') && state.reason === 'COD_NOT_READY' && decision.intent === 'CONFIRM') {
        const codRes = evaluateCodPrepaid({
          eligible: state.context?.paymentMode === 'COD',
          confirmed: true,
        });
        if (codRes.valid) {
          state = transitionState(state, STATES.CONFIRMATION, {
            trusted: true,
            patch: { pendingAction: codRes.intent },
          });
          await repo.saveState(conversationId, state, stateSeq);
          const msg = safeReply('confirm_summary', state.language, { summary: 'prepaid' });
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
          return { conversationId, messages: [msg] };
        }
      }

      if (permits('RTO') && state.reason === 'CUSTOMER_REFUSED') {
        const refRes = evaluateRefusal({
          firm: decision.intent === 'CANCEL_ORDER',
          confirmed: false,
          clarificationCount: state.captured.clarificationCount ?? 0,
        });
        if (refRes.action === 'confirm_rto') {
          state = transitionState(state, STATES.CONFIRMATION, {
            trusted: true,
            patch: { pendingAction: { operation: 'rto', reasonCode: 'CUSTOMER_REFUSED' } },
          });
          await repo.saveState(conversationId, state, stateSeq);
          const msg = safeReply('confirm_summary', state.language, { summary: 'RTO' });
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
          return { conversationId, messages: [msg] };
        }
      }

      // Default clarification
      const msg = safeReply('clarification', state.language);
      await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
      return { conversationId, messages: [msg] };
    } catch (error) {
      if (error.message === 'Publication fenced' || (await repo.load(conversationId))?.takeover && !isStopCommand(text)) {
        return { conversationId, messages: [] };
      }
      throw error;
    } finally {
      await repo.releaseTurn(conversationId, owner);
    }
  }

  async function scheduleSilenceReminder(scope, conversationId) {
    if (!jobs?.enqueue) return false;
    const repo = conversations.scoped(scope);
    const loaded = await repo.load(conversationId);
    if (!loaded || loaded.suppressed || loaded.takeover || loaded.state.reminderSent || loaded.state.confirmed) {
      return false;
    }
    const dueAt = new Date(now() + conversationConfig.reminderDelayMs);
    if (jobScope) await jobs.enqueue(jobScope, { jobType: 'handoff', deduplicationKey: `handoff:${conversationId}`,
      payload: { ref: conversationId }, dueAt: new Date(+dueAt + conversationConfig.handoffDelayMs) });
    return jobs.enqueue(jobScope ?? scope, {
      jobType: 'reminder',
      deduplicationKey: `rem:${conversationId}`,
      payload: { ref: conversationId },
      dueAt,
    });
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
