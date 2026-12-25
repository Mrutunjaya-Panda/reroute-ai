export function eligible(row, event, shipment) {
  return event?.status === 'open' && event.awb === row.awb && event.ndr_id === row.ndrId &&
    event.reason_code === row.reasonCode && event.attempt_no === 1 && shipment?.awb === row.awb &&
    shipment.status === 'NDR' && shipment.opted_out === false && shipment.next_attempt === null &&
    shipment.payment_mode === event.payment_mode && shipment.payment_mode !== 'PREPAID_PENDING' &&
    shipment.timeline.length === 1 && shipment.timeline[0].event === 'DELIVERY_FAILED';
}

export async function allocate(repo, args, initialize) {
  const row = await repo.claim(args);
  if (!row || row.current) return row;
  if (!await repo.touch(row)) return null;
  let id;
  try { id = await initialize(row); }
  finally { await repo.finish(row, id); }
  return id ? repo.current(args.ownerHash) : null;
}
