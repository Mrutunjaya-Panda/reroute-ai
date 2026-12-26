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

  if (flag(env.OWNER_SMOKE_ENABLED)) {
    const start = Date.parse(env.OWNER_SMOKE_START), end = Date.parse(env.OWNER_SMOKE_END);
    if (!enabled || !flag(env.TMS_DEMO_ENABLED) || flag(env.EVAL_ROUTES_ENABLED) || env.GEMINI_API_KEY ||
        !(end > start && end - start <= 900000) || ![env.OWNER_SMOKE_START,env.OWNER_SMOKE_END].every(v=>v.endsWith('Z'))) invalid();
    Object.defineProperty(config, 'smoke', { value: Object.freeze({ start, end,
      awb: nonEmpty(env.OWNER_SMOKE_AWB), date: nonEmpty(env.OWNER_SMOKE_DATE), slot: nonEmpty(env.OWNER_SMOKE_SLOT) }) });
  }
  if (enabled) {
    if (env.COST_MODEL) {
      const { COST_MODEL: model, COST_AS_OF: date } = env;
      if (!/^gemini-[a-z0-9.-]{1,64}$/.test(model) || !/^20\d\d-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date) invalid();
      const amount = key => {
        const value = Number(env[key]);
        if (!(value > 0 && value <= 100000)) invalid();
        return value;
      };
      config.prices = Object.freeze({ model, date, input: amount('COST_INPUT_USD_PER_MILLION'),
        output: amount('COST_OUTPUT_USD_PER_MILLION'), fx: amount('COST_INR_PER_USD') });
    }
    config.poolSize = bounded('DEMO_POOL_SIZE', 5, 50);
    config.chatLimit = bounded('CHAT_RATE_LIMIT', 20, 60);
    config.assignmentTtlMs = bounded('DEMO_ASSIGNMENT_TTL_MS', 3600000, 86400000);
    const sessionSecret = nonEmpty(env.BROWSER_SESSION_SECRET, 32);
    if ([env.TMS_ENCRYPTION_KEY, env.TMS_FINGERPRINT_KEY, env.DEMO_TMS_API_KEY, env.GEMINI_API_KEY].includes(sessionSecret)) invalid();
    const demoUser = nonEmpty(env.DEMO_OPERATOR_USER);
    const demoPassHash = nonEmpty(env.DEMO_OPERATOR_PASS_HASH);
    // Private access is opt-in as a complete group. Reject partial provisioning.
    const privateEnabled = [env.PRIVATE_OPERATOR_USER, env.PRIVATE_OPERATOR_PASS_HASH, env.PRIVATE_TENANT_ACL]
      .some(value => value !== undefined && value !== '');
    const privateUser = privateEnabled ? nonEmpty(env.PRIVATE_OPERATOR_USER) : null;
    const privatePassHash = privateEnabled ? nonEmpty(env.PRIVATE_OPERATOR_PASS_HASH) : null;
    if (demoUser.toLowerCase() === privateUser?.toLowerCase() || demoUser.length > 128 || privateUser?.length > 128) invalid();
    const hashes = privateEnabled ? [demoPassHash, privatePassHash] : [demoPassHash];
    if (demoPassHash === privatePassHash || hashes.some(h =>
      !/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(h) || h === sessionSecret)) invalid();

    const privateTenantAcl = Object.freeze(privateEnabled
      ? nonEmpty(env.PRIVATE_TENANT_ACL).split(',').map(s => s.trim()) : []);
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
