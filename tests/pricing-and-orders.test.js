import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CATALOG, AGED_DEFAULT } from '../functions/_lib/data.js';
import { buildOrder, mergeAged, agedPlan, agedPublic, validateConfig, phoneUS, publicCatalog } from '../functions/_lib/core.js';
import { CUSTOMER, CB, LT, PRE } from './helpers.js';

const aged = mergeAged(null);
const order = (items, customer = CUSTOMER) => buildOrder({ customer, items }, aged);

describe('prices are unchanged from the v10 PHP site', () => {
  it('catalog totals match config.php', () => {
    const snap = Object.fromEntries(Object.entries(CATALOG).map(([id, p]) => [id, p.quote ? 'quote' : Object.values(p.tiers).map((t) => `${t.qty}/${t.total}`).join(' ')]));
    expect(snap).toEqual({
      'fe-leads': '50/800 100/1400 250/3000', 'fe-lt': '10/450 25/1000 50/1800', 'fe-pre': '5/1100 10/2000 20/3600',
      'ma-leads': '50/1100 100/1900 250/4000', 'ma-lt': '10/650 25/1450 50/2600',
      'aca-leads': '50/700 100/1200 250/2500', 'aca-lt': '10/400 25/900 50/1600',
      'mp-leads': '50/1750 100/3100 250/6750', 'mp-lt': 'quote', 'iul-leads': '50/3250 100/5800 250/12500', 'iul-lt': 'quote',
    });
  });
  it('static fallback catalog.json matches the server catalog', () => {
    const file = JSON.parse(readFileSync(new URL('../public/assets/data/catalog.json', import.meta.url), 'utf8'));
    expect(file.products).toEqual(publicCatalog());
  });
  it('aged default prices', () => {
    const p = (s) => Object.values(AGED_DEFAULT.services[s].ages).map((a) => a.shared.price);
    expect(p('fe')).toEqual([8, 6, 4, 3]); expect(p('ma')).toEqual([8, 6, 4, 3]);
    expect(p('mp')).toEqual([10, 8, 6, 4]); expect(p('iul')).toEqual([10, 8, 6, 4]); expect(p('aca')).toEqual([6, 4, 3, 2]);
    expect(AGED_DEFAULT.min_order).toBe(200); expect(AGED_DEFAULT.budgets).toEqual([200, 500, 750, 1000]);
  });
});

describe('aged math', () => {
  it('$500 FE gives 63x$8=$504, 84x$6=$504, 125x$4=$500, 167x$3=$501', () => {
    const r = ['7-30', '31-60', '61-90', '90+'].map((a) => agedPlan(aged, 'fe', a, 'shared', 500));
    expect(r.map((x) => [x.qty, x.price, x.total, x.over])).toEqual([[63, 8, 504, 4], [84, 6, 504, 4], [125, 4, 500, 0], [167, 3, 501, 1]]);
  });
  it('total is never below the budget for every service, age and budget', () => {
    for (const [sid, sv] of Object.entries(aged.services)) for (const aid of Object.keys(sv.ages)) for (const b of aged.budgets) {
      const p = agedPlan(aged, sid, aid, 'shared', b);
      expect(p.ok).toBe(true);
      expect(p.total).toBeGreaterThanOrEqual(b);
      expect(p.qty).toBe(Math.ceil(b / p.price));
    }
  });
  it('exclusive is not offered without an exclusive price', () => {
    expect(agedPlan(aged, 'fe', '7-30', 'exclusive', 500)).toEqual({ ok: false, reason: 'not_offered' });
    expect(agedPublic(aged).services.fe.ages[0].dist.exclusive).toBeUndefined();
  });
  it('exclusive works when the admin sets a price', () => {
    const c = mergeAged({ services: { fe: { ages: { '7-30': { exclusive: { price: 12 } } } } } });
    expect(agedPlan(c, 'fe', '7-30', 'exclusive', 500)).toMatchObject({ ok: true, qty: 42, total: 504 });
    expect(agedPlan(c, 'fe', '7-30', 'shared', 500)).toMatchObject({ ok: true, qty: 63 });
  });
  it('limited and unavailable inventory', () => {
    const c = mergeAged({ services: { fe: { ages: { '7-30': { shared: { stock: 50 } }, '31-60': { shared: { stock: 0 } } } } } });
    expect(agedPlan(c, 'fe', '7-30', 'shared', 500)).toMatchObject({ ok: false, reason: 'limited', max: 50 });
    expect(agedPlan(c, 'fe', '31-60', 'shared', 500)).toMatchObject({ ok: false, reason: 'unavailable' });
    expect(agedPlan(c, 'fe', '7-30', 'shared', 200)).toMatchObject({ ok: true, qty: 25 });
  });
  it('disabled services / ages are unavailable and hidden', () => {
    const c = mergeAged({ services: { iul: { enabled: false }, fe: { ages: { '90+': { enabled: false } } } } });
    expect(agedPlan(c, 'iul', '7-30', 'shared', 500).ok).toBe(false);
    expect(agedPublic(c).services.iul).toBeUndefined();
    expect(agedPublic(c).services.fe.ages.map((a) => a.id)).toEqual(['7-30', '31-60', '61-90']);
  });
  it('budget must be one of the offered budgets and >= minimum order', () => {
    expect(agedPlan(aged, 'fe', '7-30', 'shared', 499).reason).toBe('budget');
    expect(agedPlan(aged, 'fe', '7-30', 'shared', 100).reason).toBe('budget');
    expect(agedPlan(aged, 'fe', '7-30', 'shared', '500abc').reason).toBe('budget');
  });
});

describe('order validation (12 checkout scenarios, server side)', () => {
  it('1. callback only', () => {
    const r = order([{ lid: 'a', id: 'fe-leads:pro', q: 1, config: CB }]);
    expect(r.subtotal).toBe(1400);
    expect(r.lines[0]).toMatchObject({ campaign: 'Callback Leads', units: 100, unit_price: 14 });
    expect(r.lines[0].config.map((c) => c.display)).toEqual(['Jane Agency', 'CSV File']);
  });
  it('2. transfer only', () => {
    const r = order([{ lid: 'a', id: 'fe-lt:starter', q: 1, config: LT }]);
    expect(r.subtotal).toBe(450);
    expect(r.lines[0].config.find((c) => c.key === 'primary_phone').display).toBe('(214) 555-0199');
  });
  it('3. pre-closed needs at least one carrier and "other" name when Other is picked', () => {
    expect(order([{ lid: 'a', id: 'fe-pre:starter', config: {} }]).status).toBe(422);
    const bad = order([{ lid: 'a', id: 'fe-pre:starter', config: { carriers: ['other'] } }]);
    expect(bad.body.errors.items.a.other_carrier).toBeTruthy();
    const ok = order([{ lid: 'a', id: 'fe-pre:starter', config: { carriers: ['other'], other_carrier: 'Gerber Life' } }]);
    expect(ok.subtotal).toBe(1100);
  });
  it('4. two callbacks', () => {
    const r = order([{ lid: 'a', id: 'fe-leads:starter', config: CB }, { lid: 'b', id: 'ma-leads:starter', config: { ...CB, delivery: 'crm' } }]);
    expect(r.lines).toHaveLength(2); expect(r.subtotal).toBe(1900);
  });
  it('5. two transfers with different numbers', () => {
    const r = order([{ lid: 'a', id: 'fe-lt:pro', config: LT }, { lid: 'b', id: 'ma-lt:pro', config: { ...LT, primary_phone: '3055550100' } }]);
    expect(r.lines.map((l) => l.config[0].display)).toEqual(['(214) 555-0199', '(305) 555-0100']);
  });
  it('6. three to four products', () => {
    const r = order([
      { lid: 'a', id: 'fe-leads:elite', config: CB }, { lid: 'b', id: 'aca-lt:starter', config: LT },
      { lid: 'c', id: 'fe-pre:pro', config: PRE }, { lid: 'd', id: 'aged:fe:7-30:shared', b: 500, config: CB },
    ]);
    expect(r.lines).toHaveLength(4); expect(r.subtotal).toBe(3000 + 400 + 2000 + 504);
  });
  it('7. removed line is simply absent (no orphan config is accepted)', () => {
    const r = order([{ lid: 'b', id: 'ma-leads:starter', config: CB }]);
    expect(r.lines.map((l) => l.lid)).toEqual(['b']);
  });
  it('8. quantity change keeps the config and multiplies the price', () => {
    const r = order([{ lid: 'a', id: 'fe-leads:starter', q: 3, config: CB }]);
    expect(r.lines[0]).toMatchObject({ packs: 3, units: 150, subtotal: 2400 }); expect(r.lines[0].config).toHaveLength(2);
  });
  it('10. incomplete submit is blocked with field errors', () => {
    const r = order([{ lid: 'a', id: 'fe-lt:starter', config: { backup_phone: '123' } }], { ...CUSTOMER, phone: '555', states: [] });
    expect(r.status).toBe(422);
    expect(Object.keys(r.body.errors.customer).sort()).toEqual(['phone', 'states']);
    expect(Object.keys(r.body.errors.items.a).sort()).toEqual(['backup_phone', 'primary_phone']);
  });
  it('12. same product twice with different settings stays two separate lines', () => {
    const r = order([{ lid: 'a', id: 'fe-lt:starter', config: LT }, { lid: 'b', id: 'fe-lt:starter', config: { ...LT, primary_phone: '4045550111' } }]);
    expect(r.lines).toHaveLength(2); expect(r.lines[0].lid).not.toBe(r.lines[1].lid);
    expect(r.lines[1].config[0].display).toBe('(404) 555-0111');
  });
  it('duplicate line ids are made unique', () => {
    const r = order([{ lid: 'x', id: 'fe-leads:starter', config: CB }, { lid: 'x', id: 'fe-leads:starter', config: CB }]);
    expect(new Set(r.lines.map((l) => l.lid)).size).toBe(2);
  });
  it('custom transfer hours require start, end and days', () => {
    const bad = order([{ lid: 'a', id: 'fe-lt:starter', config: { ...LT, hours: 'custom' } }]);
    expect(Object.keys(bad.body.errors.items.a).sort()).toEqual(['custom_days', 'custom_end', 'custom_start']);
    const ok = order([{ lid: 'a', id: 'fe-lt:starter', config: { ...LT, hours: 'custom', custom_start: '09:00', custom_end: '17:00', custom_days: ['mon', 'fri', 'xxx'] } }]);
    expect(ok.lines[0].config.find((c) => c.key === 'custom_days').value).toEqual(['mon', 'fri']);
  });
  it('empty cart is rejected', () => {
    expect(order([]).status).toBe(400);
    expect(order([{ id: 'nope:pro' }]).status).toBe(400);
  });
});

describe('tampering is rejected or ignored', () => {
  it('client prices / totals are ignored; server re-prices', () => {
    const r = order([{ lid: 'a', id: 'fe-leads:pro', q: 1, price: 1, total: 1, unit: 0.01, subtotal: 1, config: CB }]);
    expect(r.subtotal).toBe(1400); expect(r.lines[0].pack_price).toBe(1400);
  });
  it('tampered aged budget is rejected', () => {
    expect(order([{ lid: 'a', id: 'aged:fe:7-30:shared', b: 10, config: CB }]).status).toBe(409);
    expect(order([{ lid: 'a', id: 'aged:fe:7-30:shared', b: 501, config: CB }]).status).toBe(409);
  });
  it('aged line cannot be bought as exclusive without an exclusive price', () => {
    expect(order([{ lid: 'a', id: 'aged:fe:7-30:exclusive', b: 500, config: CB }]).status).toBe(409);
  });
  it('quote-only products (MP / IUL live transfers) cannot be ordered at a price', () => {
    expect(order([{ lid: 'a', id: 'mp-lt:starter', config: LT }]).status).toBe(400);
    expect(order([{ lid: 'a', id: 'iul-lt:pro', config: LT }]).status).toBe(400);
  });
  it('quantity is clamped to 1..20 and lines to 20', () => {
    expect(order([{ lid: 'a', id: 'fe-leads:starter', q: 999, config: CB }]).lines[0].packs).toBe(20);
    expect(order([{ lid: 'a', id: 'fe-leads:starter', q: -4, config: CB }]).lines[0].packs).toBe(1);
    const many = Array.from({ length: 30 }, (_, i) => ({ lid: `l${i}`, id: 'fe-leads:starter', config: CB }));
    expect(order(many).lines).toHaveLength(20);
  });
  it('unknown states and invalid select values are dropped / rejected', () => {
    const r = order([{ lid: 'a', id: 'fe-leads:starter', config: { ...CB, delivery: 'fax' } }], { ...CUSTOMER, states: ['TX', 'ZZ', 'tx'] });
    expect(r.body.errors.items.a.delivery).toBeTruthy();
    const ok = order([{ lid: 'a', id: 'fe-leads:starter', config: CB }], { ...CUSTOMER, states: ['TX', 'ZZ', 'tx'] });
    expect(ok.customer.states).toEqual(['TX']);
  });
  it('text fields are cleaned of HTML', () => {
    const [, snap] = validateConfig('fe-leads', { mention_agency: '<script>x</script>Acme', delivery: 'pdf' });
    expect(snap[0].display).toBe('xAcme');
  });
  it('US phone validation', () => {
    expect(phoneUS('+1 (312) 555-0142')).toBe('(312) 555-0142');
    expect(phoneUS('0125550142')).toBeNull();
    expect(phoneUS('3121555014')).toBeNull();
  });
});
