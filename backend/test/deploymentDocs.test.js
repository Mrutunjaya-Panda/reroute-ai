import { test, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const read = file => readFileSync(resolve(root, file), 'utf8');
const platform = ['README.md', 'docs/runbook.md', 'docs/phase4-platform.md'];
const owners = [4, 5].map(n => `docs/evidence/phase${n}-owner.md`);

test('runbook is public and relative links resolve', () => {
  expect(spawnSync('git', ['check-ignore', '-q', '--', 'docs/runbook.md'], { cwd: root }).status).toBe(1);
  const evidence = readdirSync(resolve(root, 'docs/evidence')).filter(f => f.endsWith('.md'));
  for (const file of ['README.md', ...evidence.map(f => `docs/evidence/${f}`)]) {
    for (const [, href] of read(file).matchAll(/\]\(([^)\s]+)/g)) {
      if (/^(?:#|\/|\w+:)/.test(href)) continue;
      const path = resolve(root, dirname(file), decodeURIComponent(href.split(/[?#]/)[0]));
      expect(existsSync(path), `${file}: ${href}`).toBe(true);
    }
  }
});

test.each(platform)('%s documents disabled features', file => {
  const text = read(file);
  expect(text).toMatch(/replenishment is off by default and not env-configurable/i);
  expect(text).not.toMatch(/bounded replenishment|replenishment is (?:capped|enabled|active)/i);
  expect(text).toMatch(/Cloudflare scheduler is (not deployed|disabled).*never a correctness dependency.*keep-alive/i);
});

test('public examples exclude sensitive data and production reset', () => {
  expect(read('.env.example')).toMatch(/^# Phases 1-5 grouped configuration/);
  for (const file of [...platform, ...owners, 'render.yaml', '.env.example']) {
    const text = read(file);
    const sensitive = /AIza[\w-]{30}|ghp_\w{30}|mongodb(?:\+srv)?:\/\/[^\s/]+@|\b[6-9]\d{9}\b|pilot-data\/[\w.-]+|(?:KEY|TOKEN|SECRET|PASS_HASH)=\S{12,}|[\w.+-]+@[\w.-]+\.\w+/i;
    // Hygiene owns exact example assignments, including the placeholder URI.
    const scanned = file === '.env.example' ? text.split('\n').filter(line => line.startsWith('#')).join('\n') : text;
    expect(sensitive.test(scanned), file).toBe(false);
    for (const line of text.split('\n').filter(s => s.includes('/fixture/reset'))) {
      expect(line).toMatch(/loopback/i);
      expect(line).toMatch(/test/i);
      expect(line).toMatch(/(?:never|does not exist) in production/i);
    }
  }
});

test('one free Render service with only public config values', () => {
  const yaml = read('render.yaml');
  expect(yaml.match(/- type:.+/g)).toEqual(['- type: web']);
  for (const setting of ['plan: free', 'healthCheckPath: /health', 'buildCommand: npm ci --include=dev && npm run build', 'startCommand: npm start']) {
    expect(yaml.split(/\r?\n/).map(s => s.trim())).toContain(setting);
  }
  const settings = Object.fromEntries([...yaml.matchAll(/key: (\w+)\s+value: "?([^"\s]+)/g)].map(m => m.slice(1)));
  expect(settings).toEqual({ NODE_VERSION: '22.23.1', NODE_ENV: 'production', HOST: '0.0.0.0', LOG_LEVEL: 'info', TRUST_PROXY_HOPS: '1' });
  expect(yaml).toMatch(/MONGODB_URI\s+sync: false/);
});

test('owner window separates authorization, measurement and private replay', () => {
  expect(read(owners[0])).toMatch(/Phase 5 Run B.*phase5-owner\.md/);
  const text = read(owners[1]);
  const checks = {
    A: ['Mrutunjaya-Panda/reroute-ai', 'https://reroute-ai-2jxn.onrender.com', 'read-only `GET /v1/pincodes/{pincode}', 'no address writes', 'missing-CSRF', 'tenant denial'],
    B: ['Owner smoke is mutually exclusive with evaluator and Gemini', 'EMPTY namespace B', 'exactly one signed and confirmed synthetic reattempt', 'Never delete the ledger or reuse a dirty store', 'read-back'],
    C: ['cold start', 'real idle', 'elapsed time', '/health', '/ready'],
    D: ['official 300 deterministic-only', 'zero official turns to Gemini', 'aggregate-only', 'ignored `local-evaluation/`'],
  };
  for (const [run, terms] of Object.entries(checks)) {
    const section = text.split(`## Run ${run}`)[1].split('## Run ')[0];
    for (const term of terms) expect(section).toContain(term);
    expect(text).toMatch(new RegExp(`^\\| ${run} \\| +[^ |][^|]*\\|`, 'm'));
  }
});
