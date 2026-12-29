export const VALID_SLOTS = Object.freeze(['morning', 'afternoon', 'evening']);

const IST_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function toIstDateString(epochMs) {
  return IST_FORMATTER.format(new Date(epochMs));
}

function addDaysIst(dateStr, days) {
  const base = new Date(`${dateStr}T12:00:00+05:30`);
  base.setUTCDate(base.getUTCDate() + days);
  return toIstDateString(base.getTime());
}

export function isSundayIst(dateStr) {
  const d = new Date(`${dateStr}T12:00:00+05:30`);
  return d.getUTCDay() === 0;
}

export function reattemptDateOptions(now = Date.now) {
  const today = toIstDateString(now());
  const labels = ['today', 'tomorrow', 'day_after_tomorrow', 'three_days_later'];
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return Object.freeze(labels.map((relative, offset) => {
    const date = addDaysIst(today, offset);
    return Object.freeze({ date, relative, weekday: weekdays[new Date(`${date}T12:00:00+05:30`).getUTCDay()] });
  }).filter(option => !isSundayIst(option.date)));
}

export function normalizeSlot(slotInput) {
  if (typeof slotInput !== 'string') return null;
  const s = slotInput.trim().toLowerCase();
  return VALID_SLOTS.includes(s) ? s : null;
}

export function resolveReattemptDate(dateInput, now = Date.now) {
  if (typeof dateInput !== 'string' || !dateInput.trim()) {
    return { valid: false, reason: 'missing_date' };
  }
  const today = toIstDateString(now());
  const raw = dateInput.trim().toLowerCase();

  let resolved = null;
  if (raw === 'today' || raw === 'aaj') resolved = today;
  else if (raw === 'tomorrow' || raw === 'kal') resolved = addDaysIst(today, 1);
  else if (raw === 'day after tomorrow' || raw === 'parso') resolved = addDaysIst(today, 2);
  else if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) resolved = raw;
  else if (/^days:(\d{1,2})$/.test(raw)) resolved = addDaysIst(today, Number(raw.slice(5)));
  else if (/^weekday:(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/.test(raw)) {
    const names = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const target = names.indexOf(raw.slice(8));
    const current = new Date(`${today}T12:00:00+05:30`).getUTCDay();
    resolved = addDaysIst(today, (target - current + 7) % 7);
  } else if (/^md:(\d{2})-(\d{2})$/.test(raw)) {
    const [, month, day] = /^md:(\d{2})-(\d{2})$/.exec(raw);
    const year = Number(today.slice(0, 4));
    const candidate = `${year}-${month}-${day}`;
    resolved = candidate < today ? `${year + 1}-${month}-${day}` : candidate;
  }

  if (!resolved || !Number.isFinite(Date.parse(`${resolved}T12:00:00+05:30`)) ||
      toIstDateString(Date.parse(`${resolved}T12:00:00+05:30`)) !== resolved)
    return { valid: false, reason: 'invalid_date_format' };

  const maxDate = addDaysIst(today, 3);
  if (resolved < today || resolved > maxDate) {
    return { valid: false, reason: 'date_out_of_window' };
  }
  if (isSundayIst(resolved)) {
    return { valid: false, reason: 'sunday_not_allowed' };
  }

  return { valid: true, date: resolved };
}

export function repeatSummary(date, slot) {
  return `${date} (${slot})`;
}

export function mergeSchedule(previous, decision, now) {
  if(decision.withdrawn===true)return {};
  const {dateToken = previous.date, date = dateToken, slot = previous.slot} = decision;
  let candidate=date;
  if(decision.draftDays!==undefined){
    const anchor=resolveReattemptDate(previous.date,now);
    candidate=anchor.valid&&Number.isInteger(decision.draftDays)&&Math.abs(decision.draftDays)<=3
      ?addDaysIst(anchor.date,decision.draftDays):null;
  }
  const day = resolveReattemptDate(candidate,now);
  const validSlot = normalizeSlot(slot);
  const captured = {};
  if (day.valid) captured.date = day.date;
  if (validSlot) captured.slot = validSlot;
  return captured;
}

export function resolveReattemptChoice({ dateInput, slotInput, now = Date.now } = {}) {
  const dateResult = resolveReattemptDate(dateInput, now);
  if (!dateResult.valid) return dateResult;

  const slot = normalizeSlot(slotInput);
  if (!slot) return { valid: false, reason: 'invalid_slot' };

  return {
    valid: true,
    date: dateResult.date,
    slot,
    summary: repeatSummary(dateResult.date, slot),
  };
}
