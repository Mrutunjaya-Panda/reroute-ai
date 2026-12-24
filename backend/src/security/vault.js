import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

function deny() { throw new Error('Credential unavailable'); }

function aad({ tenantId, credentialId, version }) {
  for (const id of [tenantId, credentialId]) {
    if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id)) deny();
  }
  if (!Number.isSafeInteger(version) || version < 1) deny();
  return Buffer.from(`reroute:tms:v1:${tenantId}:${credentialId}:${version}`);
}

function validate(value) {
  if (typeof value !== 'string' || !/^[!-~]{1,4096}$/.test(value)) deny();
  return value;
}

function decode(text, size) {
  if (typeof text !== 'string') deny();
  const bytes = Buffer.from(text, 'base64');
  if (bytes.toString('base64') !== text || bytes.length !== size) deny();
  return bytes;
}

// Bind the trusted transport once, never accept a decrypt callback from a request.
export function createVault({ encryptionKey, fingerprintKey }, adapter) {
  for (const key of [encryptionKey, fingerprintKey]) {
    if (!Buffer.isBuffer(key) || key.length !== 32) deny();
  }
  if (encryptionKey.equals(fingerprintKey) || typeof adapter !== 'function') deny();
  const encryption = Buffer.from(encryptionKey);
  const lookup = Buffer.from(fingerprintKey);
  const digest = (purpose, value) => createHmac('sha256', lookup)
    .update(`reroute:tms:${purpose}:v1\0`).update(validate(value)).digest('hex');

  function seal(binding, value) {
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', encryption, nonce);
    cipher.setAAD(aad(binding));
    const encrypted = Buffer.concat([cipher.update(validate(value)), cipher.final()]);
    return {
      format: 1, nonce: nonce.toString('base64'), ciphertext: encrypted.toString('base64'),
      tag: cipher.getAuthTag().toString('base64'),
    };
  }

  function dispatch(binding, envelope, request) {
    let value;
    try {
      const { format, nonce, ciphertext, tag } = envelope;
      if (format !== 1 || typeof ciphertext !== 'string') deny();
      const decipher = createDecipheriv('aes-256-gcm', encryption, decode(nonce, 12), { authTagLength: 16 });
      decipher.setAAD(aad(binding));
      decipher.setAuthTag(decode(tag, 16));
      const data = decode(ciphertext, Buffer.byteLength(ciphertext, 'base64'));
      value = Buffer.concat([decipher.update(data), decipher.final()]).toString();
    } catch { deny(); }
    return adapter(value, request);
  }

  return Object.freeze({
    seal, dispatch,
    fingerprint: value => digest('lookup', value),
    budgetToken: value => digest('budget', value),
  });
}
