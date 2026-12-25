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
  const config = {
    enabled,
    sessionTtlMs: 28800000, // 8 hours
    maxLoginAttempts: 5,
    lockoutWindowMs: 900000, // 15 minutes
  };

  if (enabled) {
    const sessionSecret = nonEmpty(env.BROWSER_SESSION_SECRET, 32);
    const demoUser = nonEmpty(env.DEMO_OPERATOR_USER);
    const demoPassHash = nonEmpty(env.DEMO_OPERATOR_PASS_HASH);
    const privateUser = nonEmpty(env.PRIVATE_OPERATOR_USER);
    const privatePassHash = nonEmpty(env.PRIVATE_OPERATOR_PASS_HASH);
    if (demoUser === privateUser) invalid();

    const aclRaw = typeof env.PRIVATE_TENANT_ACL === 'string' ? env.PRIVATE_TENANT_ACL : '';
    const privateTenantAcl = Object.freeze(
      aclRaw.split(',').map((s) => s.trim()).filter(Boolean)
    );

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
