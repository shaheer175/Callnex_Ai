/*
 * POST /api/stripe-webhook - the ONLY automatic way an order becomes PAID (it stays Pending until the admin confirms it).
 * Stripe > Developers > Webhooks > endpoint https://callnexai.com/api/stripe-webhook
 * Events: checkout.session.completed (and checkout.session.async_payment_succeeded).
 * Secret: STRIPE_WEBHOOK_SECRET (whsec_...). Signature tolerance 600 s.
 */
import { verifyStripeSignature, loadOrder, saveOrder, notifyTeam, orderEmailText, fmtMoney } from '../_lib/core.js';

const text = (s, status = 200) => new Response(s, { status, headers: { 'Content-Type': 'text/plain; charset=UTF-8' } });

export async function onRequestPost({ request, env }) {
  const secret = env.STRIPE_WEBHOOK_SECRET || '';
  const payload = await request.text();
  const sig = request.headers.get('Stripe-Signature') || '';
  if (!secret || !payload || !sig) return text('Not configured', 400);
  if (payload.length > 256 * 1024) return text('Too large', 413);
  if (!(await verifyStripeSignature(payload, sig, secret, 600))) return text('Bad signature', 400);

  let ev;
  try { ev = JSON.parse(payload); } catch { return text('Bad payload', 400); }
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(ev?.type)) {
    const obj = ev.data?.object || {};
    const id = String(obj.client_reference_id || obj.metadata?.order || '');
    const o = await loadOrder(env, id);
    if (o && obj.payment_status === 'paid' && o.payment_status !== 'paid') {
      o.payment_status = 'paid';
      // Stays Pending: the admin confirms the order (Pending -> Active) in /admin.
      o.paid_at = new Date().toISOString();
      o.stripe_amount = Number(obj.amount_total || 0) / 100;
      await saveOrder(env, o);
      await notifyTeam(env, `PAID: order ${id} - $${fmtMoney(o.total)}`,
        `Stripe confirmed payment for order ${id}.\n\n${orderEmailText(o, 'Credit / debit card', 'stripe')}`, o.customer.email);
    }
  }
  return text('ok');
}

export function onRequest() {
  return text('Method not allowed', 405);
}
