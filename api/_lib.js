// Shared helpers for the server functions (files starting with _ are not public routes).
export const SB_URL = 'https://aciiccbuncqvrjsfhuzk.supabase.co';
export const SB_KEY = 'sb_publishable_k33QyDNwE6OkFXVQMw2B1Q_XfRDn9oh'; // public key
export const PP_CLIENT_ID = 'BAASTtgzD2VTpaKne8mjQ2PzPsMPvDb18b8isz5uD8t0YV8kqzn04nIzVOmqyNP-vqgtW700BboUPf9JzM'; // public
export const PP_API = 'https://api-m.paypal.com';
export const PLANS = { basic: 35, pro: 100, premium: 150 };

// Who is signed in (from the user's Supabase token)?
export async function getUser(auth) {
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const r = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: auth } });
  return r.ok ? r.json() : null;
}

// Supabase with the secret key (server only). Vercel env: SUPABASE_SECRET_KEY
export function sbAdmin(path, opts = {}) {
  const k = (process.env.SUPABASE_SECRET_KEY || '').trim();
  return fetch(SB_URL + '/rest/v1/' + path, {
    ...opts,
    headers: { apikey: k, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(opts.headers || {}) },
  });
}

// PayPal access token. Vercel env: PAYPAL_SECRET
export async function ppToken() {
  const sec = (process.env.PAYPAL_SECRET || '').trim();
  const r = await fetch(PP_API + '/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(PP_CLIENT_ID + ':' + sec).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error('paypal auth failed: ' + (await r.text()));
  return (await r.json()).access_token;
}

export async function pp(path, opts = {}) {
  const t = await ppToken();
  return fetch(PP_API + path, { ...opts, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
}
