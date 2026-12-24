import { event } from './tms.js';

export function syntheticPage(page) {
  const data = Array.from({ length: 50 }, (_, i) => {
    const index = (page - 1) * 50 + i;
    return { ...event, awb: `TEST_${index}`, ndr_id: `TEST-${index}` };
  });
  return { page, data, total: 2000, per_page: 50, next_page: page === 40 ? null : page + 1 };
}
