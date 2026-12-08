/* GET /api/packages - public catalog, checkout form definitions, states, aged config and live offers (no secrets).
 *  ?code=XYZ also checks a coupon code (rate limited) and returns it as "coupon" when it is live. */
import { FORMS, MAP, STATES } from '../_lib/data.js';
import { json, publicCatalog, catalogCfg, agedCfg, agedPublic, loadOffers, offerState, offerPublic, rateLimit, loadPayMethods, payPublic } from '../_lib/core.js';

export async function onRequestGet({ env, request }) {
  const offers = await loadOffers(env);
  const live = offers.filter((o) => offerState(o) === 'live');
  const out = { currency: 'USD', products: publicCatalog(await catalogCfg(env)), forms: FORMS, map: MAP, states: STATES, aged: agedPublic(await agedCfg(env)),
    offers: live.filter((o) => !o.code).map(offerPublic), pay: payPublic(await loadPayMethods(env)) };
  const code = request ? String(new URL(request.url).searchParams.get('code') || '').trim().toUpperCase().slice(0, 24) : '';
  if (code) {
    if (!(await rateLimit(env, request, 'coupon', 20))) return json({ ...out, coupon: null, coupon_error: 'Too many tries. Wait a minute.' }, 429);
    const c = live.find((o) => o.code && o.code.toUpperCase() === code);
    out.coupon = c ? offerPublic(c) : null;
    if (!c) out.coupon_error = 'That code is not valid or has expired.';
  }
  return json(out);
}
