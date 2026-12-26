export function safeRedirect(value: string | null, fallback = '/'): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\') || [...value].some(character => character.charCodeAt(0) < 32)) return fallback;
  return value;
}

// Forward only navigation intent. Order state still comes from the signed-in API.
export function protectedReturn(path: string, search: string) {
  const pathname = safeRedirect(path);
  const params = new URLSearchParams(search);
  const keep = new URLSearchParams();
  if (/^\/orders\/[^/]+$/.test(pathname)) {
    if (params.get('success') === 'true') keep.set('success', 'true');
    else if (params.get('canceled') === 'true') keep.set('canceled', 'true');
    else if (params.get('view') === 'invoice') keep.set('view', 'invoice');
  } else if (pathname === '/addresses') {
    const edit = params.get('edit');
    if (edit && /^[\w-]+$/.test(edit)) keep.set('edit', edit);
    else if (params.get('new') === 'true') keep.set('new', 'true');
    if (params.get('redirect') === '/checkout') keep.set('redirect', '/checkout');
  }
  return keep.size ? pathname + '?' + keep : pathname;
}

export function verificationTarget(pathname: string, search: string) {
  const target = pathname === '/login' || pathname === '/verify-email'
    ? safeRedirect(new URLSearchParams(search).get('redirect'), '')
    : pathname + search;
  return allowedVerificationReturn(target);
}

function allowedVerificationReturn(target: string) {
  const [path, query = ''] = target.split('?');
  return /^\/(orders(?:\/[\w-]+(?:\/payment)?)?|checkout|addresses|payment-methods(?:\/new)?|wishlist)$/.test(path)
    ? protectedReturn(path, query) : '';
}

export function verificationUrl(pathname: string, search: string) {
  const target = verificationTarget(pathname, search);
  return target ? '/verify-email?redirect=' + encodeURIComponent(target) : '/verify-email';
}

// Verification emails open outside the router. Only share an account-scoped
// return path across tabs. An anonymous handoff stays in the originating tab.
const returnKey = 'customforge-verify-return';
export function rememberVerificationReturn(next: string, owner?: string) {
  try {
    if (owner) sessionStorage.removeItem(returnKey);
    const storage = owner ? localStorage : sessionStorage;
    if (next) storage.setItem(returnKey, JSON.stringify({ next, owner, expires: Date.now() + 30 * 60_000 }));
    else storage.removeItem(returnKey);
  } catch { /* The verification page still has its return URL. */ }
}

export function takeVerificationReturn(owner: string) {
  for (const key of ['sessionStorage', 'localStorage'] as const) {
    try {
      const storage = window[key];
      const saved = JSON.parse(storage.getItem(returnKey) || 'null');
      if (!saved) continue;
      if (key === 'localStorage' && saved.owner !== owner) continue;
      storage.removeItem(returnKey);
      if (saved.expires > Date.now() && typeof saved.next === 'string') {
        return allowedVerificationReturn(saved.next);
      }
    } catch { /* Storage is optional. */ }
  }
  return '';
}
