import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';

function deny() {
  throw new Error('Conversation payload unavailable');
}

function aad({ tenantId, conversationId, recordType, seq }) {
  if (typeof tenantId !== 'string' || !/^[a-f0-9]{24}$/.test(tenantId)) deny();
  if (typeof conversationId !== 'string' || !/^[0-9a-f-]{36}$/i.test(conversationId)) deny();
  if (typeof recordType !== 'string' || !/^[a-zA-Z0-9_-]{1,32}$/.test(recordType)) deny();
  if (!Number.isSafeInteger(seq) || seq < 0) deny();
  return Buffer.from(`reroute:conv:v1:${tenantId}:${conversationId}:${recordType}:${seq}`);
}

function decode(text, size) {
  if (typeof text !== 'string') deny();
  const bytes = Buffer.from(text, 'base64');
  if (bytes.toString('base64') !== text || bytes.length !== size) deny();
  return bytes;
}

export function createConversationCrypto(masterKey) {
  if (!Buffer.isBuffer(masterKey) || masterKey.length !== 32) deny();
  const encryptionKey = Buffer.from(hkdfSync('sha256', masterKey, Buffer.alloc(0), Buffer.from('reroute:conv:enc:v1'), 32));
  const lookupKey = Buffer.from(hkdfSync('sha256', masterKey, Buffer.alloc(0), Buffer.from('reroute:conv:lookup:v1'), 32));

  function seal(binding, payload) {
    if (payload === undefined) deny();
    const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', encryptionKey, nonce);
    cipher.setAAD(aad(binding));
    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    return {
      format: 1,
      nonce: nonce.toString('base64'),
      ciphertext: encrypted.toString('base64'),
      tag: cipher.getAuthTag().toString('base64'),
    };
  }

  function open(binding, envelope) {
    try {
      const { format, nonce, ciphertext, tag } = envelope ?? {};
      if (format !== 1 || typeof ciphertext !== 'string') deny();
      const decipher = createDecipheriv('aes-256-gcm', encryptionKey, decode(nonce, 12), { authTagLength: 16 });
      decipher.setAAD(aad(binding));
      decipher.setAuthTag(decode(tag, 16));
      const data = decode(ciphertext, Buffer.byteLength(ciphertext, 'base64'));
      const plaintext = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
      return JSON.parse(plaintext);
    } catch {
      deny();
    }
  }

  function lookupDigest(purpose, value) {
    if (typeof purpose !== 'string' || !purpose || typeof value !== 'string' || !value) deny();
    return createHmac('sha256', lookupKey)
      .update(`reroute:conv:${purpose}:v1\0`)
      .update(value)
      .digest('hex');
  }

  return Object.freeze({ seal, open, lookupDigest });
}
