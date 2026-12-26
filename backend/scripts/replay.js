import { parseArgs } from 'node:util';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFile } from 'node:fs/promises';
import { runPublicDeterministic } from '../eval/replay.js';
import { schema } from '../src/browser/report.js';

const path = relative => fileURLToPath(new URL(relative, import.meta.url));
try {
  const { values, tokens } = parseArgs({ tokens: true, options: { help: { type: 'boolean' },
    mode: { type: 'string' }, fixtures: { type: 'string' }, out: { type: 'string' } } });
  if (values.help && tokens.length === 1) {
    console.log('--mode public-deterministic --fixtures backend/test/fixtures/public-conversations.json --out backend/eval/public-summary.json');
  } else {
    if (tokens.length !== 3 || values.mode !== 'public-deterministic' ||
        resolve(values.fixtures) !== path('../test/fixtures/public-conversations.json') ||
        resolve(values.out) !== path('../eval/public-summary.json')) throw Error();
    const { json } = await runPublicDeterministic({ fixturesPath: values.fixtures });
    schema.parse(json);
    await writeFile(values.out, JSON.stringify(json, null, 2) + '\n');
    console.log(JSON.stringify({ conversations: json.publicDeterministic.totalConversations, turns: json.publicDeterministic.totalTurns }));
  }
} catch {
  console.error(JSON.stringify({ error: 'Public replay failed; check --help and loopback rerouteTest' }));
  process.exitCode = 1;
}
