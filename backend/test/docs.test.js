import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = file => readFileSync(resolve(root, file), 'utf8');
const workspaceManifests = ['package.json', 'backend/package.json', 'frontend/package.json'];

function directDependencies() {
  const rows = [];
  for (const manifestPath of workspaceManifests) {
    const manifest = JSON.parse(read(manifestPath));
    for (const [name, version] of Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })) {
      rows.push({ manifestPath, name, version });
    }
  }
  return rows;
}

function resolvedMetadata(name) {
  const lock = JSON.parse(read('package-lock.json')).packages || {};
  for (const workspace of ['', 'backend/', 'frontend/']) {
    const entry = lock[`${workspace}node_modules/${name}`];
    if (entry) return { version: entry.version, license: entry.license };
  }
  return null;
}

function relativeLinks(markdown) {
  const links = [];
  let inFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    for (const match of line.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
      let target = match[1].trim().replace(/^<|>$/g, '').split(/\s+/)[0];
      if (/^(https?:|mailto:|#)/i.test(target)) continue;
      target = target.split('#')[0];
      if (target) links.push(decodeURIComponent(target));
    }
  }
  return links;
}

function expectLinksResolve(files) {
  const missing = [];
  for (const file of files) {
    const dir = dirname(resolve(root, file));
    for (const link of relativeLinks(read(file))) {
      if (!existsSync(resolve(dir, link))) missing.push(`${file} -> ${link}`);
    }
  }
  expect(missing, 'Relative Markdown links must resolve').toEqual([]);
}

const changedDocs = [
  'ARCHITECTURE.md',
  'THIRD_PARTY_NOTICES.md',
  'README.md',
  'docs/discovery.md',
  'docs/submission-summary.md',
  'docs/walkthrough.md',
];
const sensitive = /AIza|sk-|ghp_|-----BEGIN|mongodb(?:\+srv)?:\/\/|Bearer /i;

describe('submission documentation structure', () => {
  test('MIT license carries the standard permission text and owner copyright', () => {
    const license = read('LICENSE');
    expect(license).toContain('MIT License');
    expect(license).toContain('Copyright (c) 2026 Mrutunjaya Panda');
    expect(license).toContain('Permission is hereby granted, free of charge');
    expect(license).toContain('THE SOFTWARE IS PROVIDED "AS IS"');
  });

  test('third-party notices cover every direct dependency with resolved license metadata', () => {
    const notices = read('THIRD_PARTY_NOTICES.md');
    expect(notices).toMatch(/not legal advice/i);
    expect(notices).toContain('2026-12-26');
    for (const dep of directDependencies()) {
      const metadata = resolvedMetadata(dep.name);
      expect(metadata, `lockfile metadata for ${dep.name}`).toBeTruthy();
      expect(metadata.license, `license metadata for ${dep.name}`).toBeTruthy();
      expect(metadata.version).toBe(dep.version);
      expect(notices, `notices entry for ${dep.name}`).toContain(`**${dep.name}** \`${dep.version}\``);
      const escaped = dep.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const entry = notices.match(new RegExp(`^- \\*\\*${escaped}\\*\\*[^\\n]*$`, 'm'));
      expect(entry, `single notice line for ${dep.name}`).toBeTruthy();
      expect(entry[0]).toContain(`License: \`${metadata.license}\``);
    }
  });

  test('architecture covers context, boundaries, data, privacy, safety, durability, security, evaluation and trade-offs', () => {
    const architecture = read('ARCHITECTURE.md');
    for (const topic of [
      'System context and components',
      'Route and module boundaries',
      'Data model and tenant scoping',
      'Deterministic-first conversation engine and AI privacy boundary',
      'Safety, STOP, opt-out and prohibited promises',
      'Idempotency, read-back verification and durable jobs',
      'Authentication, isolation and operational security',
      'Evaluation pipeline and provenance',
      'Trade-offs and limitations',
    ]) {
      expect(architecture, `architecture section: ${topic}`).toContain(topic);
    }
    for (const requirement of [/zero official turns/i, /sanitized public fixtures/i, /STOP/, /generation fencing/i, /Cloudflare scheduler is not deployed/i, /EVAL_ROUTES_ENABLED/]) {
      expect(architecture).toMatch(requirement);
    }
  });

  test('changed documentation has no dead relative links or sensitive markers', () => {
    expectLinksResolve(changedDocs);
    for (const file of changedDocs) expect(read(file), `sensitive marker in ${file}`).not.toMatch(sensitive);
  });

  test('discovery stays within two pages and retains the seven evidence sections', () => {
    const discovery = read('docs/discovery.md');
    expect(discovery.split(/\r?\n/).length).toBeLessThanOrEqual(120);
    expect(discovery.trim().split(/\s+/).length).toBeLessThanOrEqual(1000);
    for (const heading of ['People', 'Workflow', 'Metrics', 'Scope', 'Exclusions', 'Risks', 'Assumptions']) {
      expect(discovery).toMatch(new RegExp(`^## ${heading}$`, 'm'));
    }
    expect(discovery).not.toMatch(/Phase 1 covers documentation|Phase 1 excludes/i);
    expect(discovery).toMatch(/300 sample conversations/i);
    expect(discovery, 'discovery markers').not.toMatch(sensitive);
  });

  test('submission summary is exactly three non-empty lines under 600 characters', () => {
    const raw = read('docs/submission-summary.md');
    const lines = raw.split(/\r?\n/).filter(line => line.trim().length > 0);
    expect(lines).toHaveLength(3);
    expect(raw.trim().length).toBeLessThan(600);
    expect(raw).not.toMatch(sensitive);
  });

  test('README states pending status, required sections, links and no sensitive markers', () => {
    const readme = read('README.md');
    for (const heading of ['Implemented capabilities', 'Local setup and tests', 'Architecture', 'Render deployment', 'Documentation, evidence and AI disclosure', 'Roadmap and current limitation']) {
      expect(readme).toContain(heading);
    }
    for (const target of ['ARCHITECTURE.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'docs/discovery.md', 'docs/runbook.md', 'docs/submission-summary.md', 'docs/walkthrough.md', 'docs/evidence/phase5-owner.md']) {
      expect(readme, `README must link ${target}`).toContain(`(${target})`);
    }
    expect(readme).toMatch(/pending/i);
    expect(readme).toMatch(/PARTIAL/);
    expect(readme).toMatch(/out of band/i);
    expect(readme).toMatch(/replenishment is off by default/i);
    expect(readme).not.toMatch(sensitive);
  });

  test('.env.example comments document final safety constraints with allowlisted values', () => {
    const env = read('.env.example');
    expect(env).toMatch(/replenishment is off by default and not env-configurable/i);
    expect(env).toMatch(/Owner smoke is mutually exclusive with evaluator routes and Gemini/i);
    expect(env).toMatch(/never commit real credentials/i);
    expect(env).not.toMatch(/AIza|sk-|ghp_|-----BEGIN|\.mongodb\.net/i);
  });

  test('walkthrough defines a 20-minute script and owner rehearsal checklist pending evidence', () => {
    const walkthrough = read('docs/walkthrough.md');
    for (const topic of ['0:00–0:02', '0:02–0:05', '0:05–0:13', '0:13–0:16', '0:16–0:18', '0:18–0:20', 'Demo script', 'Evaluation methodology and provenance', 'Rehearsal checklist', 'PENDING']) {
      expect(walkthrough, `walkthrough content: ${topic}`).toContain(topic);
    }
    expect(walkthrough).toMatch(/owner Run A rehearsal is \*\*PENDING\*\*/i);
    expect(walkthrough).toMatch(/out of band/i);
    expect(walkthrough).toMatch(/zero Gemini turns/i);
    expect(walkthrough).not.toMatch(sensitive);
  });

  test('AI usage log records a sanitized Phase 5 entry', () => {
    const log = read('docs/AI_USAGE_LOG.md');
    const phase5 = log.slice(log.indexOf('### 2026-12-26 — Phase 5'), log.indexOf('### 2026-12-25 — Phase 2 — Owner checkpoint'));
    expect(phase5).toContain('Phase 5');
    expect(phase5).toMatch(/owner live/i);
    expect(phase5).toMatch(/independent clean-context verification is pending/i);
    expect(phase5).toMatch(/zero official Gemini turns/i);
    expect(phase5).not.toMatch(sensitive);
  });
});
