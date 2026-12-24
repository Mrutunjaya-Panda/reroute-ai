import { randomBytes } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { createVault } from '../src/security/vault.js';

const config = { encryptionKey: randomBytes(32), fingerprintKey: randomBytes(32) };
const id = () => randomBytes(12).toString('hex');
const binding = { tenantId: id(), credentialId: id(), version: 1 };
const value = id();
const adapter = vi.fn((secret, request) => secret === value && request === 'read');
const vault = createVault(config, adapter);

it('randomizes each envelope and delivers plaintext only to the bound adapter', () => {
  const first = vault.seal(binding, value);
  const next = vault.seal(binding, value);
  expect(first.nonce !== next.nonce && first.ciphertext !== next.ciphertext).toBe(true);
  expect(JSON.stringify(first).includes(value)).toBe(false);
  expect(vault.dispatch(binding, first, 'read')).toBe(true);
});

it('derives deterministic distinct lookup and budget handles', () => {
  const other = createVault(config, adapter);
  for (const method of ['fingerprint', 'budgetToken']) {
    expect(vault[method](value) === other[method](value)).toBe(true);
    expect(vault[method](value) !== vault[method](id())).toBe(true);
  }
  expect(vault.fingerprint(value) !== vault.budgetToken(value)).toBe(true);
});

it.each(['format', 'tag', 'nonce', 'ciphertext', 'tenantId', 'credentialId', 'version'])('rejects changed %s before dispatch', field => {
  adapter.mockClear();
  const envelope = vault.seal(binding, value);
  const context = { ...binding };
  if (field in context) context[field] = field === 'version' ? 2 : id();
  else if (field === 'format') envelope.format++;
  else {
    const bytes = Buffer.from(envelope[field], 'base64');
    bytes[0] ^= 1;
    envelope[field] = bytes.toString('base64');
  }
  expect(() => vault.dispatch(context, envelope)).toThrow('Credential unavailable');
  expect(adapter.mock.calls.length).toBe(0);
});

it('refuses shared key material and invalid header values', () => {
  expect(() => createVault({ ...config, fingerprintKey: config.encryptionKey }, adapter)).toThrow();
  expect(() => vault.seal(binding, '\r\n')).toThrow();
});
