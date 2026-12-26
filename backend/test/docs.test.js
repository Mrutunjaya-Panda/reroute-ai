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

const changedDocs = ['ARCHITECTURE.md', 'THIRD_PARTY_NOTICES.md'];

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
    const sensitive = /AIza|sk-|ghp_|-----BEGIN|mongodb(?:\+srv)?:\/\/|Bearer /i;
    for (const file of changedDocs) expect(read(file), `sensitive marker in ${file}`).not.toMatch(sensitive);
  });
});
