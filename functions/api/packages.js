/* GET /api/packages - public catalog, checkout form definitions, states and aged config (no secrets). */
import { FORMS, MAP, STATES } from '../_lib/data.js';
import { json, publicCatalog, catalogCfg, agedCfg, agedPublic } from '../_lib/core.js';

export async function onRequestGet({ env }) {
  return json({ currency: 'USD', products: publicCatalog(await catalogCfg(env)), forms: FORMS, map: MAP, states: STATES, aged: agedPublic(await agedCfg(env)) });
}
