import { randomUUID } from 'node:crypto';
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
    const ctx = await contextLoader.load({ awb, ndrId, deadlineMs, signal });

    const existing = await repo.findActive({ awb: ctx.awb, ndrId: ctx.ndrId });
    if (existing) {
      return {
        conversationId: existing.conversationId,
        reused: true,
        messages: [],
      };
    }

    const langChoice = selectInitialLanguage({ preferred: ctx.preferredLanguage });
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

    return { conversationId, reused: false, messages };
  }

  async function turn(scope, { conversationId, text = '', addressDraft = null, serviceabilityEvidence = null, signal } = {}) {
    const repo = conversations.scoped(scope);
    const owner = randomUUID();
    const acquired = await repo.acquireTurn(conversationId, owner, deadlineMs);
    if (!acquired) {
      throw new Error('Conversation turn busy');
    }

    try {
      const loaded = await repo.load(conversationId);
      if (!loaded) throw new Error('Conversation not found');

      let state = loaded.state;
      let stateSeq = loaded.stateSeq;

      await repo.appendMessage(conversationId, { role: 'customer', text, at: now() });

      if (loaded.suppressed || state.suppressed || loaded.takeover || state.takeover) {
        return { conversationId, messages: [] };
      }

      if (jobs?.cancelByRef) {
        await jobs.cancelByRef(scope, conversationId, ['reminder', 'handoff']);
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
            deadlineMs,
            signal,
          });
        }

        const messages = stopDecision.ack ? [safeReply('stop_ack', state.language)] : [];
        for (const msg of messages) {
          await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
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

      if (decision.intent === 'SWITCH_LANGUAGE' && decision.language) {
        const nextLang = switchLanguage({ current: state.language, explicit: decision.language });
        const nextStep = state.step === STATES.LANGUAGE_CHOICE ? STATES.CAPTURE : state.step;
        state = transitionState(state, nextStep, { trusted: true, patch: { language: nextLang } });
        await repo.saveState(conversationId, state, stateSeq);
        const msg = safeReply(`greeting_${state.reason}`, nextLang);
        await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
        return { conversationId, messages: [msg] };
      }

      // 4. Confirmation handling
      if (state.step === STATES.CONFIRMATION && decision.intent === 'CONFIRM') {
        const confirmationId = `confirm:${conversationId}:${state.pendingAction?.operation ?? 'action'}:${stateSeq}`;
        state = transitionState(state, STATES.DISPATCH, { trusted: true, patch: { confirmed: true } });
        stateSeq = await repo.saveState(conversationId, state, stateSeq);

        const dispatchRes = await dispatch({
          scope,
          conversationId,
          confirmationId,
          version,
          intent: state.pendingAction,
          deadlineMs,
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
      if (state.reason === 'ADDRESS_ISSUE' && addressDraft) {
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

      if (decision.intent === 'RESCHEDULE' && (decision.dateToken || decision.date) && decision.slot) {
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

      if (state.reason === 'COD_NOT_READY' && decision.intent === 'CONFIRM') {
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

      if (state.reason === 'CUSTOMER_REFUSED') {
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
    return jobs.enqueue(scope, {
      jobType: 'reminder',
      deduplicationKey: `rem:${conversationId}`,
      payload: { ref: conversationId },
      dueAt,
    });
  }

  async function handleReminderJob(scope, job) {
    const conversationId = job?.payload?.ref;
    const repo = conversations.scoped(scope);
    const loaded = await repo.load(conversationId);
    if (!loaded || loaded.suppressed || loaded.takeover || loaded.state.reminderSent || loaded.state.confirmed) {
      return { status: 'cancelled' };
    }
    const msg = safeReply('reminder', loaded.state.language);
    await repo.appendMessage(conversationId, { role: 'assistant', text: msg, at: now() });
    if (deliverySink) await deliverySink({ conversationId, type: 'reminder', text: msg });

    const nextState = { ...loaded.state, reminderSent: true };
    await repo.saveState(conversationId, nextState, loaded.stateSeq);

    if (jobs?.enqueue) {
      await jobs.enqueue(scope, {
        jobType: 'handoff',
        deduplicationKey: `handoff:${conversationId}`,
        payload: { ref: conversationId },
        dueAt: new Date(now() + conversationConfig.handoffDelayMs),
      });
    }
    return { status: 'completed' };
  }

  async function takeover(scope, conversationId, { operatorMessage = null } = {}) {
    const repo = conversations.scoped(scope);
    const loaded = await repo.load(conversationId);
    if (!loaded) throw new Error('Conversation not found');
    if (jobs?.cancelByRef) {
      await jobs.cancelByRef(scope, conversationId, ['reminder', 'handoff']);
    }
    await repo.markTakeover(conversationId, true);
    if (operatorMessage) {
      await repo.appendMessage(conversationId, { role: 'operator', text: operatorMessage, at: now() });
    }
    return { conversationId, takeover: true };
  }

  return Object.freeze({
    init,
    turn,
    scheduleSilenceReminder,
    handleReminderJob,
    takeover,
  });
}
