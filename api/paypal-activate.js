// After a user subscribes with PayPal: check the subscription with PayPal, then upgrade their account.
import { getUser, sbAdmin, pp } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    const user = await getUser(req.headers.authorization);
    if (!user) return res.status(401).json({ error: 'login required' });
    const id = String((req.body || {}).subscriptionID || '').replace(/[^A-Za-z0-9-]/g, '');
    if (!id) return res.status(400).json({ error: 'missing subscription' });

    const r = await pp('/v1/billing/subscriptions/' + id);
    const sub = await r.json();
    if (!r.ok) return res.status(400).json({ error: 'subscription not found' });
    if (sub.custom_id !== user.id) return res.status(403).json({ error: 'subscription belongs to another user' });
    if (!['ACTIVE', 'APPROVED'].includes(sub.status)) return res.status(400).json({ error: 'subscription not active: ' + sub.status });

    const plans = await (await sbAdmin('paypal_plans?select=plan,paypal_plan_id')).json();
    const match = plans.find(p => p.paypal_plan_id === sub.plan_id);
    if (!match) return res.status(400).json({ error: 'unknown plan' });

    const u = await sbAdmin('profiles', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({ id: user.id, email: user.email, plan: match.plan, paypal_sub_id: id }),
    });
    if (!u.ok) return res.status(500).json({ error: 'save failed', detail: await u.text() });
    res.status(200).json({ ok: true, plan: match.plan });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
