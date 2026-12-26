import {afterEach,describe,it,expect,vi} from 'vitest';
import {protectedReturn, rememberVerificationReturn, safeRedirect, takeVerificationReturn, verificationTarget, verificationUrl} from '@/lib/safe-redirect';
describe('protected navigation', () => {
  it.each([
    ['/orders/one', '?success=true&session_id=private', '/orders/one?success=true'],
    ['/orders/one', '?canceled=true', '/orders/one?canceled=true'],
    ['/orders/one', '?view=invoice', '/orders/one?view=invoice'],
    ['/addresses', '?edit=addr12', '/addresses?edit=addr12'],
    ['/addresses', '?new=true&redirect=/checkout', '/addresses?new=true&redirect=%2Fcheckout'],
    ['/addresses', '?edit=addr12&redirect=//example.org', '/addresses?edit=addr12'],
    ['/checkout', '?token=secret&success=true', '/checkout'],
  ])('retains only relevant intent for %s%s through email verification', (path, search, expected) => {
    const target = protectedReturn(path, search);
    expect(target).toBe(expected);
    const url = verificationUrl('/login', '?redirect=' + encodeURIComponent(target));
    expect(verificationTarget('/verify-email', url.split('?')[1])).toBe(expected);
  });

  it.each(['//example.org', 'https://example.org', '/verify-email/link', '/login', '/reset-password/secret'])(
    'does not forward verification to %s', target => {
      expect(verificationUrl('/login', '?redirect=' + encodeURIComponent(target))).toBe('/verify-email');
    },
  );
});

describe('verification handoff', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
  function mockBrowser() {
    const store = () => {
      const map = new Map<string, string>();
      return { getItem: map.get.bind(map), setItem: map.set.bind(map), removeItem: map.delete.bind(map) };
    };
    const browser = { localStorage: store(), sessionStorage: store() };
    vi.stubGlobal('window', browser);
    vi.stubGlobal('localStorage', browser.localStorage);
    vi.stubGlobal('sessionStorage', browser.sessionStorage);
  }
  it('only restores an account destination once for the right user', () => {
    mockBrowser();
    rememberVerificationReturn('/orders/123?view=invoice', 'alex');
    expect(takeVerificationReturn('bob')).toBe('');
    expect(takeVerificationReturn('alex')).toBe('/orders/123?view=invoice');
    expect(takeVerificationReturn('alex')).toBe('');
  });
  it('discards expired or unsafe destinations', () => {
    mockBrowser();
    vi.useFakeTimers();
    rememberVerificationReturn('/addresses?edit=home');
    vi.advanceTimersByTime(31 * 60_000);
    expect(takeVerificationReturn('alex')).toBe('');
    rememberVerificationReturn('//other.test');
    expect(takeVerificationReturn('alex')).toBe('');
  });
});

describe('safe login and address return paths',()=>{
 it.each([null,'','javascript:alert(1)','https://evil.test','//evil.test','/\\evil.test','/\n/evil.test'])('returns home for missing or unsafe redirect %s',value=>expect(safeRedirect(value)).toBe('/'));
 it('preserves local route and query',()=>expect(safeRedirect('/orders/order?tab=payment')).toBe('/orders/order?tab=payment'));
});
