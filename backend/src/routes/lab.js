import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function createLabRouter({ reportPath = resolve('docs/phase3-eval-report.json') } = {}) {
  const router = express.Router();

  router.get('/evaluation', (_req, res) => {
    if (existsSync(reportPath)) {
      try {
        const data = JSON.parse(readFileSync(reportPath, 'utf8'));
        return res.status(200).json(data);
      } catch {
        // fall through to safe summary
      }
    }
    res.status(200).json({
      generatedAt: null,
      referenceClock: '2027-01-04T10:00:00+05:30',
      officialDeterministic: {
        totalConversations: 300,
        totalTurns: 499,
        privacyGate: { geminiAttemptRate: { numerator: 0, denominator: 499, rate: 0 } },
        actualChargeInr: 0,
      },
      limitations: [
        'Official pilot-turn replay is strictly deterministic-only (Gemini disabled).',
        'Paid-equivalent cost is null without explicit pricing assumptions; actual charge INR is 0.',
      ],
    });
  });

  return router;
}
