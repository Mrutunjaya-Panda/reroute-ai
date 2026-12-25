import { replenish } from '../demo/replenish.js';
import { reasons } from '../browser/input.js';

export async function maintainDemo({ sync, repo, enabled = false, ...deps }) {
  await repo.expire();
  const checkpoint = await sync.checkpoint();
  if (!checkpoint) return sync.start();
  if (checkpoint.page !== null || !enabled) return false;
  for (const reason of reasons) {
    if (await repo.count(reason) < 2) return replenish({ repo, reason, ...deps });
  }
  return false;
}
