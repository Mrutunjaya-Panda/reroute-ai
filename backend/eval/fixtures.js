import { readFileSync } from 'node:fs';

export function loadOfficialConversations(filePath) {
  const lines = readFileSync(filePath, 'utf8').split(/\r?\n/).filter(Boolean);
  return lines.map((line) => {
    const row = JSON.parse(line);
    return Object.freeze({
      id: row.id ?? row.conversation_id,
      reasonCode: row.reason_code ?? row.reasonCode,
      language: row.language ?? null,
      city: row.city ?? null,
      turns: Array.isArray(row.turns) ? [...row.turns] : [],
    });
  });
}

export function loadOfficialGold(filePath) {
  const lines = readFileSync(filePath, 'utf8').split(/\r?\n/).filter(Boolean);
  const gold = new Map();
  for (const line of lines) {
    const row = JSON.parse(line);
    const id = row.id ?? row.conversation_id;
    gold.set(id, row.gold ?? {});
  }
  return gold;
}

export function loadPublicFixtures(filePath) {
  const data = JSON.parse(readFileSync(filePath, 'utf8'));
  const descriptors = (data.fixtures ?? []).map((f) =>
    Object.freeze({
      id: f.id,
      awb: f.awb,
      ndrId: f.ndrId,
      reasonCode: f.reasonCode,
      language: f.language,
      city: f.city,
      turns: [...(f.turns ?? [])],
    })
  );
  const expectations = new Map((data.fixtures ?? []).map((f) => [f.id, f.expectation ?? {}]));
  return { descriptors, expectations };
}
