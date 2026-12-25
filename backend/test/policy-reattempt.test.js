import { describe, expect, it } from 'vitest';
import { resolveReattemptChoice, toIstDateString } from '../src/policies/reattempt.js';

describe('policies/reattempt', () => {
  const mondayMorningIst = () => new Date('2027-01-04T10:00:00+05:30').getTime();

  it('accepts today through +3 inclusive excluding Sunday', () => {
    expect(resolveReattemptChoice({ dateInput: 'today', slotInput: 'morning', now: mondayMorningIst })).toEqual({
      valid: true,
      date: '2027-01-04',
      slot: 'morning',
      summary: '2027-01-04 (morning)',
    });
    expect(resolveReattemptChoice({ dateInput: 'tomorrow', slotInput: 'AFTERNOON', now: mondayMorningIst }).date).toBe('2027-01-05');
    expect(resolveReattemptChoice({ dateInput: '2027-01-07', slotInput: 'evening', now: mondayMorningIst }).valid).toBe(true);
    expect(resolveReattemptChoice({ dateInput: '2027-01-08', slotInput: 'morning', now: mondayMorningIst })).toEqual({
      valid: false,
      reason: 'date_out_of_window',
    });
  });

  it('rejects Sunday for new scheduling and invalid slots', () => {
    const thursdayIst = () => new Date('2027-01-07T10:00:00+05:30').getTime();
    expect(resolveReattemptChoice({ dateInput: '2027-01-10', slotInput: 'morning', now: thursdayIst })).toEqual({
      valid: false,
      reason: 'sunday_not_allowed',
    });
    expect(resolveReattemptChoice({ dateInput: 'today', slotInput: 'night', now: mondayMorningIst })).toEqual({
      valid: false,
      reason: 'invalid_slot',
    });
  });

  it('handles IST midnight boundary between 18:29:59Z and 18:30:00Z', () => {
    expect(toIstDateString(new Date('2027-01-04T18:29:59Z').getTime())).toBe('2027-01-04');
    expect(toIstDateString(new Date('2027-01-04T18:30:00Z').getTime())).toBe('2027-01-05');
  });
});
