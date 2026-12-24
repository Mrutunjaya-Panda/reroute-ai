// Create once at composition time. Only the injected authenticators resolve identities.
export function createScopeBoundary({ authenticate, resolveWorker, demoTenantId }) {
  const identities = new WeakMap();
  const grants = new WeakMap();
  const scopes = new WeakMap();
  const valid = value => typeof value === 'string' && value.trim().length > 0;
  if (!valid(demoTenantId)) throw new Error('Demo tenant required');

  function mint(tenantId, resource, action) {
    const scope = Object.freeze(Object.create(null));
    scopes.set(scope, { tenantId, resource, action });
    return scope;
  }

  async function authentication(req, res, next) {
    const principal = await authenticate(req);
    if (!principal) return res.sendStatus(401);
    identities.set(req, principal);
    next();
  }

  function authorize(resource, action, roles) {
    const allowed = new Set(roles);
    return (req, res, next) => {
      grants.delete(req);
      const principal = identities.get(req);
      if (!principal || !allowed.has(principal.role) || !valid(resource) || !valid(action)) {
        return res.sendStatus(403);
      }
      grants.set(req, { resource, action, principal });
      next();
    };
  }

  function bindTenant(req, res, next) {
    const grant = grants.get(req);
    grants.delete(req);
    if (!grant) return res.sendStatus(403);
    const { resource, action, principal } = grant;
    const { role, tenantId } = principal;
    // A private operator's active tenant must also occur in the trusted ACL.
    const permitted = (role === 'DEMO_OPERATOR' && tenantId === demoTenantId)
      || (role === 'PRIVATE_OPERATOR' && Array.isArray(principal.tenantIds) && principal.tenantIds.includes(tenantId))
      || (role === 'EVALUATOR' && tenantId !== demoTenantId);
    if (!permitted || !valid(tenantId) || (req.params.tenantId !== undefined && req.params.tenantId !== tenantId)) {
      return res.sendStatus(403);
    }
    res.locals.scope = mint(tenantId, resource, action);
    next();
  }

  async function workerScope(claim) {
    const job = await resolveWorker?.(claim);
    if (!valid(job?.tenantId) || !valid(job.resource) || !valid(job.action)) throw new Error('Invalid worker claim');
    return mint(job.tenantId, job.resource, job.action);
  }

  function tenantFor(scope, resource, action) {
    const grant = scopes.get(scope);
    if (!grant || grant.resource !== resource || grant.action !== action) throw new Error('Forbidden scope');
    return grant.tenantId;
  }

  return Object.freeze({ authentication, authorize, bindTenant, workerScope, tenantFor });
}
