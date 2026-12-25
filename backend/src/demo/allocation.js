export function createDemoAllocator({ demoPool }) {
  async function allocate(scope, { ownerHash, reasonCode, excludeAwbs = [] } = {}) {
    const repo = demoPool.scoped(scope);
    const claimed = await repo.claim({ ownerHash, reasonCode, excludeAwbs });
    if (!claimed) return { ok: false, reason: 'pool_exhausted' };
    return {
      ok: true,
      awb: claimed.awb,
      ndrId: claimed.ndrId,
      reasonCode: claimed.reasonCode,
      generation: claimed.generation,
    };
  }

  return Object.freeze({ allocate });
}
