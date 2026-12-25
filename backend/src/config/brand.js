const DEFAULT_BRAND = Object.freeze({
  brandId: 'default',
  displayName: 'ReRoute Delivery Support',
  tone: 'polite',
});

const BRANDS = new Map([
  ['default', DEFAULT_BRAND],
  ['express', Object.freeze({ brandId: 'express', displayName: 'Express Courier', tone: 'concise' })],
]);

export function resolveBrandConfig(brandId = 'default') {
  if (typeof brandId !== 'string' || !brandId.trim()) return DEFAULT_BRAND;
  return BRANDS.get(brandId.trim().toLowerCase()) ?? DEFAULT_BRAND;
}
