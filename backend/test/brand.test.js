import { describe, expect, it } from 'vitest';
import { resolveBrandConfig } from '../src/config/brand.js';

describe('config/brand', () => {
  it('resolves known brands and falls back safely to default', () => {
    expect(resolveBrandConfig('express').displayName).toBe('Express Courier');
    expect(resolveBrandConfig('unknown').brandId).toBe('default');
    expect(resolveBrandConfig(null).brandId).toBe('default');
  });
});
