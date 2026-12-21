// Daily (Vercel cron): accounts whose PayPal subscription is no longer active go back to free.
import { sbAdmin, pp } from './_lib.js';

export default async function handler(req, res) {
  try {
    const rows = await (await sbAdmin('profiles?plan=neq.free&paypal_sub_id=not.is.null&select=id,paypal_sub_id')).json();
    let downgraded = 0;
    for (const row of rows) {
      const r = await pp('/v1/billing/subscriptions/' + encodeURIComponent(row.paypal_sub_id));
      const sub = r.ok ? await r.json() : null;
      if (!sub || sub.status !== 'ACTIVE') {
        await sbAdmin('profiles?id=eq.' + row.id, { method: 'PATCH', body: JSON.stringify({ plan: 'free' }) });
        downgraded++;
      }
    }
    res.status(200).json({ ok: true, checked: rows.length, downgraded });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
}
