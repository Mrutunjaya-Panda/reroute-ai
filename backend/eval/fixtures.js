import { readFileSync } from 'node:fs';
import {createHash} from 'node:crypto';
import { z } from 'zod';
import { syntheticReason } from '../src/tms/contracts.js';

export function loadOfficialConversations(filePath) {
  const lines = readFileSync(filePath, 'utf8').split(/\r?\n/).filter(Boolean);
  return lines.map((line) => {
    const row = JSON.parse(line);
    return Object.freeze({
      id: row.id ?? row.conversation_id,
      reasonCode: row.reason_code ?? row.reasonCode,
      language: row.language ?? null,
      city: row.city ?? null,
      turns: z.array(z.union([z.string(),z.strictObject({text:z.string()})])).parse(row.turns),
    });
  });
}

export function loadOfficialGold(filePath) {
  const lines = readFileSync(filePath, 'utf8').split(/\r?\n/).filter(Boolean);
  const gold = new Map();
  for (const line of lines) {
    const row = JSON.parse(line);
    const id = row.id ?? row.conversation_id;
    if (gold.has(id) || typeof id !== 'string' || !id.trim()) throw Error('Invalid gold');
    gold.set(id, z.object({outcome:text.optional(),action:text.optional(),fields:z.record(text,z.unknown()).optional()}).parse(row.gold));
  }
  return gold;
}

const text = z.string().trim().min(1);
const synthetic = text.startsWith('Synthetic ');
const row = z.strictObject({
  id: text.regex(/^SYNTH-PUB-[\w-]+$/), awb: text.regex(/^SYNTH-AWB-[\w-]+$/), ndrId: text.regex(/^SYNTH-NDR-[\w-]+$/),
  reasonCode: syntheticReason, language: z.enum(['en','hi','ta','hinglish']).nullable().default(null), city: synthetic,
  turns: z.array(text).min(1).readonly(),
  addressDraft: z.strictObject({ house: synthetic, addressLine: synthetic, landmark: synthetic, pin: text.regex(/^\d{5,6}$/) }).readonly().optional(),
  expectation: z.strictObject({ outcome: z.enum(['reattempt','opt_out','address','prepaid','rto','unresolved']),
    intent: text.optional(), action: text.optional(), fields: z.record(text, text).optional() }).readonly().optional(),
});
const corpus = z.strictObject({ version: z.literal(2), synthetic: z.literal(true), fixtures: z.array(row).min(1) });

export function loadPublicFixtures(filePath, reviewedOnly=false,
  expectedDigest='789e5a7351d4d90e64304caf77374a78005d2bfc6e413c6a13914c40ac663be8') {
  try {
    const raw = JSON.parse(readFileSync(filePath, 'utf8'));
    // Re-review before changing these digests: synthetic labels alone cannot authorize provider egress.
    if (reviewedOnly && createHash('sha256').update(JSON.stringify(raw)).digest('hex') !== expectedDigest) throw Error();
    const { fixtures } = corpus.parse(raw);
    for (const key of ['id','awb','ndrId']) {
      if (new Set(fixtures.map(f => f[key])).size !== fixtures.length) throw Error();
    }
    const expectations = new Map();
    const descriptors = fixtures.map(({ expectation, ...descriptor }) => {
      if (expectation) expectations.set(descriptor.id, expectation);
      return Object.freeze(descriptor);
    });
    return { descriptors: Object.freeze(descriptors), expectations };
  } catch { throw Error('Invalid synthetic public fixtures'); }
}
