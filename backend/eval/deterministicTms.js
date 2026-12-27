const ORIGIN = 'https://d2fx6o52qv8n2b.cloudfront.net';

export function createDeterministicTms({
  initialShipments = {},
  ndrByAwb = {},
  serviceablePincodes = new Set(['560001', '110001', '400001']),
  unserviceablePincodes = new Set(['999999']),
} = {}) {
  const shipments = new Map(Object.entries(initialShipments).map(([k, v]) => [k, { ...v }]));
  const ndrs = new Map(Object.entries(ndrByAwb));
  const idempotency = new Map();
  const requests = [];

  async function fetchImpl(url, options = {}) {
    const parsed = new URL(url);
    if (parsed.origin !== ORIGIN) {
      return new Response(JSON.stringify({ error: 'forbidden_origin' }), { status: 403 });
    }
    const method = (options.method ?? 'GET').toUpperCase();
    const path = parsed.pathname;
    const idemKey = options.headers?.['idempotency-key'] ?? options.headers?.['Idempotency-Key'] ?? null;
    const request = { method, path, hasIdempotencyKey: Boolean(idemKey) };
    requests.push(request);

    if (method === 'GET' && path === '/v1/ndr') {
      const awb = parsed.searchParams.get('awb');
      const data = awb ? (ndrs.get(awb) ?? []).map(e => ({ ...e, status: 'open' })) : [...ndrs.values()].flat();
      return Response.json({ data, page: 1, per_page: awb ? 1 : 50, total: data.length, next_page: null });
    }

    if (method === 'GET' && path.startsWith('/v1/shipments/')) {
      const awb = decodeURIComponent(path.slice('/v1/shipments/'.length));
      const shipment = shipments.get(awb);
      if (!shipment) return Response.json({ error: 'not_found' }, { status: 404 });
      return Response.json(shipment);
    }

    if (method === 'GET' && path.startsWith('/v1/pincodes/')) {
      const pincode = decodeURIComponent(path.slice('/v1/pincodes/'.length));
      const valid = /^\d{6}$/.test(pincode) && (serviceablePincodes.has(pincode) || unserviceablePincodes.has(pincode));
      const serviceable = valid && serviceablePincodes.has(pincode) && !unserviceablePincodes.has(pincode);
      return Response.json({ pincode, valid, serviceable }, { status: 200 });
    }

    if (method === 'POST') {
      if (idemKey && idempotency.has(idemKey)) {
        const cached = idempotency.get(idemKey);
        return Response.json(cached.body, { status: cached.status });
      }
      const body = options.body ? JSON.parse(options.body) : {};
      request.body = structuredClone(body);
      const [, , , awb, operation] = path.split('/');
      const shipment = shipments.get(awb);
      if (!shipment) return Response.json({ error: 'not_found' }, { status: 404 });

      const events = { reattempt: 'REATTEMPT_SCHEDULED', address: 'ADDRESS_UPDATED', 'payment-mode': 'PAYMENT_LINK_SENT', rto: 'RTO_CONFIRMED', 'opt-out': 'CUSTOMER_OPTED_OUT' };
      if (path.endsWith('/reattempt')) {
        shipment.status = 'REATTEMPT_SCHEDULED';
        shipment.next_attempt = { date: body.date, slot: body.slot };
      } else if (path.endsWith('/address')) {
        const pin = body.pincode;
        if (!/^\d{6}$/.test(pin) || !serviceablePincodes.has(pin) || unserviceablePincodes.has(pin)) {
          return Response.json({ error: { code: 'NOT_SERVICEABLE', message: 'Unsupported PIN' } }, { status: 422 });
        }
        shipment.address = { ...body };
      } else if (path.endsWith('/payment-mode')) {
        shipment.payment_mode = 'PREPAID_PENDING';
        shipment.payment_link = 'https://pay.example.invalid/pending';
      } else if (path.endsWith('/rto')) {
        shipment.status = 'RTO_CONFIRMED';
      } else if (path.endsWith('/opt-out')) {
        shipment.opted_out = true;
      } else {
        return Response.json({ error: 'unknown_operation' }, { status: 404 });
      }

      (shipment.timeline ??= []).push({ at: '2027-01-04T04:30:00Z', event: events[operation], detail: '' });
      const resBody = structuredClone({ payment_link: null, ...shipment });
      if (idemKey) idempotency.set(idemKey, { status: 200, body: resBody });
      return Response.json(resBody, { status: 200 });
    }

    return Response.json({ error: 'not_found' }, { status: 404 });
  }

  return Object.freeze({
    fetchImpl,
    requests: () => [...requests],
    getShipment: (awb) => shipments.get(awb) ?? null,
  });
}
