/*
 * POST /api/order - checkout.
 *  - Re-prices every line from the server catalog: data.js defaults + admin prices in KV "pricing" (browser prices are never trusted).
 *  - Validates the customer and every line's own configuration (FORMS).
 *  - Saves the order to KV, emails the team + customer, optionally creates a Stripe Checkout session.
 *  - An order becomes PAID only through /api/stripe-webhook or an admin change.
 */
import { json, readBody, sameOrigin, rateLimit, clean, buildOrder, agedCfg, catalogCfg, loadOffers, listOrders, newOrderId, saveOrder, logEvent, logError,
  orderEmailText, notifyTeam, sendMail, createStripeSession, fmtMoney, fromEmail, loadPayMethods, payReady, invoiceEmail, PAY_LABEL } from '../_lib/core.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ ok: false, error: 'Forbidden.' }, 403);
  const body = await readBody(request);
  if (body.error) return json({ ok: false, error: body.error }, body.status);
  const input = body.fields;
  if (clean(input.website) !== '') return json({ ok: true, order: 'CNX-0', mode: 'invoice' });
  if (!(await rateLimit(env, request, 'order', 8))) return json({ ok: false, error: 'Too many requests. Please wait a minute and try again.' }, 429);

  const offers = await loadOffers(env);
  // First-order offers: only when this email has no earlier order.
  let firstOrder;
  if (offers.some((o) => o.first_order && o.enabled)) {
    const email = String(input?.customer?.email ?? '').trim().toLowerCase();
    firstOrder = !(await listOrders(env)).some((o) => String(o.customer?.email || '').toLowerCase() === email);
  }
  const built = buildOrder(input, await agedCfg(env), await catalogCfg(env), offers, { firstOrder });
  if (built.status) return json(built.body, built.status);

  const method = ['zelle', 'ach'].includes(input.method) ? input.method : 'card';
  const pm = method === 'card' ? null : await loadPayMethods(env);
  if (pm && !payReady(pm, method)) return json({ ok: false, error: `${PAY_LABEL[method]} is not available right now. Please choose another payment method.` }, 400);
  const order = newOrderId();
  const discounts = built.discounts || 0;
  const record = {
    order, created: new Date().toISOString(), order_status: 'pending', payment_status: 'unpaid',
    payment_method: method, payment_mode: 'invoice', stripe_session: '',
    customer: built.customer, items: built.lines, subtotal: built.subtotal, discounts, total: Math.round((built.subtotal - discounts) * 100) / 100,
  };

  record.history = [{ status: 'pending', at: record.created, by: 'website' }];

  let redirect = '';
  if (method === 'card' && env.STRIPE_SECRET_KEY) {
    const s = await createStripeSession(env, record).catch((e) => ({ ok: false, why: e.message }));
    if (s.ok) { redirect = s.url; record.stripe_session = s.id; record.payment_mode = 'stripe'; }
    else await logError(env, `Stripe: ${s.why}`);
  } else if (method === 'card') {
    record.payment_mode = 'card-link';
  } else {
    record.payment_mode = 'invoice';
  }
  const mode = record.payment_mode;
  const payLabel = method === 'card' ? PAY_LABEL.card : `${PAY_LABEL[method]} (invoice with our ${PAY_LABEL[method]} details emailed to the customer)`;

  const saved = await saveOrder(env, record).catch(() => false);
  await logEvent(env, 'order', { order, name: record.customer.name, email: record.customer.email, total: record.total }).catch(() => {});

  const sent = await notifyTeam(env, `New CallNexAI order ${order} - $${fmtMoney(record.total)}`, orderEmailText(record, payLabel, mode), record.customer.email);
  if (sent.why) await logError(env, `order ${order}: ${sent.why}`);
  if (!sent.ok && !saved) return json({ ok: false, error: `We could not record your order. Please email ${fromEmail(env)}.` }, 500);

  if (pm) {
    const inv = invoiceEmail(env, record, pm);
    const r = await sendMail(env, [record.customer.email], inv.subject, `Hi ${record.customer.name},\n\nThank you for your order with CallNexAI. Here is your invoice.\n\n${inv.text}`, fromEmail(env), inv.html);
    if (r.why) await logError(env, `invoice ${order}: ${r.why}`);
    if (r.ok && saved) { record.invoiced_at = new Date().toISOString(); await saveOrder(env, record).catch(() => {}); }
    return json({ ok: true, order, mode: method, total: record.total, redirect: '', emailed: sent.ok, invoiced: r.ok });
  }
  const conf = `Hi ${record.customer.name},\n\nThank you for your order with CallNexAI.\n\n${orderEmailText(record, payLabel, mode, true)}`
    + (mode === 'stripe'
      ? '\nPlease complete your payment on the secure Stripe page. If you closed it, reply to this email and we will resend the link.\n'
      : '\nOur team will contact you shortly to confirm your details and to send your secure payment link.\n')
    + `\nQuestions? Reply to this email or write to ${fromEmail(env)}.\n\nCallNexAI\n`;
  await sendMail(env, [record.customer.email], `Your CallNexAI order ${order}`, conf, fromEmail(env));

  return json({ ok: true, order, mode, total: record.total, redirect, emailed: sent.ok });
}

export function onRequest() {
  return json({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
}
