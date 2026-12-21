// One-time: creates the PayPal product and the 3 monthly plans, saves their ids in Supabase.
import { sbAdmin, pp, PLANS } from './_lib.js';

export default async function handler(req, res) {
  try {
    const have = await (await sbAdmin('paypal_plans?select=*')).json();
    if (Array.isArray(have) && have.length) return res.status(200).json({ ok: true, plans: have, note: 'already set up' });

    const prod = await pp('/v1/catalogs/products', {
      method: 'POST',
      body: JSON.stringify({ name: 'Munjiz AI', description: 'Munjiz AI subscription', type: 'SERVICE', category: 'SOFTWARE' }),
    });
    const p = await prod.json();
    if (!prod.ok) return res.status(500).json({ step: 'product', error: p });

    const names = { basic: 'Munjiz AI Basic', pro: 'Munjiz AI Pro', premium: 'Munjiz AI Premium' };
    const rows = [];
    for (const [plan, price] of Object.entries(PLANS)) {
      const r = await pp('/v1/billing/plans', {
        method: 'POST',
        body: JSON.stringify({
          product_id: p.id, name: names[plan], status: 'ACTIVE',
          billing_cycles: [{ frequency: { interval_unit: 'MONTH', interval_count: 1 }, tenure_type: 'REGULAR', sequence: 1, total_cycles: 0,
            pricing_scheme: { fixed_price: { value: String(price), currency_code: 'USD' } } }],
          payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 1 },
        }),
      });
      const j = await r.json();
      if (!r.ok) return res.status(500).json({ step: 'plan ' + plan, error: j });
      rows.push({ plan, paypal_plan_id: j.id, price });
    }
    const s = await sbAdmin('paypal_plans', { method: 'POST', body: JSON.stringify(rows) });
    if (!s.ok) return res.status(500).json({ step: 'save', error: await s.text() });
    res.status(200).json({ ok: true, plans: rows });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
