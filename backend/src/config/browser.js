function invalid() {
  throw new Error('Invalid browser configuration');
}

function flag(value) {
  if (value === 'true') return true;
  if (value === undefined || value === '' || value === 'false') return false;
  invalid();
}

function nonEmpty(value, minLen = 1) {
  if (typeof value !== 'string' || value.trim().length < minLen) invalid();
  return value.trim();
}

export function loadBrowserConfig(env = {}) {
  const enabled = flag(env.BROWSER_AUTH_ENABLED);
  function bounded(name, fallback, max) {
    const value = env[name] ?? String(fallback);
    if (!/^[1-9]\d*$/.test(value) || Number(value) > max) invalid();
    return Number(value);
  }
  const config = {
    enabled,
    sessionTtlMs: 28800000, // 8 hours
    maxLoginAttempts: 5,
    lockoutWindowMs: 900000, // 15 minutes
  };

  if (enabled) {
    config.poolSize = bounded('DEMO_POOL_SIZE', 5, 50);
    config.chatLimit = bounded('CHAT_RATE_LIMIT', 20, 60);
    config.assignmentTtlMs = bounded('DEMO_ASSIGNMENT_TTL_MS', 3600000, 86400000);
    const sessionSecret = nonEmpty(env.BROWSER_SESSION_SECRET, 32);
    if ([env.TMS_ENCRYPTION_KEY, env.TMS_FINGERPRINT_KEY, env.DEMO_TMS_API_KEY, env.GEMINI_API_KEY].includes(sessionSecret)) invalid();
    const demoUser = nonEmpty(env.DEMO_OPERATOR_USER);
    const demoPassHash = nonEmpty(env.DEMO_OPERATOR_PASS_HASH);
    const privateUser = nonEmpty(env.PRIVATE_OPERATOR_USER);
    const privatePassHash = nonEmpty(env.PRIVATE_OPERATOR_PASS_HASH);
    if (demoUser.toLowerCase() === privateUser.toLowerCase() || [demoUser, privateUser].some(u => u.length > 128)) invalid();
    if (demoPassHash === privatePassHash || [demoPassHash, privatePassHash].some(h =>
      !/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(h) || h === sessionSecret)) invalid();

    const aclRaw = typeof env.PRIVATE_TENANT_ACL === 'string' ? env.PRIVATE_TENANT_ACL : '';
    const privateTenantAcl = Object.freeze(
      aclRaw.split(',').map((s) => s.trim())
    );
    if (privateTenantAcl.length > 100 || new Set(privateTenantAcl).size !== privateTenantAcl.length ||
        privateTenantAcl.some(id => !/^[\w-]{1,128}$/.test(id))) invalid();

    Object.defineProperties(config, {
      sessionSecret: { value: sessionSecret },
      demoUser: { value: demoUser },
      demoPassHash: { value: demoPassHash },
      privateUser: { value: privateUser },
      privatePassHash: { value: privatePassHash },
      privateTenantAcl: { value: privateTenantAcl },
    });
  }

  return Object.freeze(config);
}
