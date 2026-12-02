/* Test helpers: in-memory KV that mimics the Cloudflare KV API used by the functions. */
export class MemoryKV {
  constructor() { this.m = new Map(); }
  async get(k) { return this.m.has(k) ? this.m.get(k) : null; }
  async put(k, v) { this.m.set(k, String(v)); }
  async delete(k) { this.m.delete(k); }
  async list({ prefix = '' } = {}) {
    return { keys: [...this.m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true };
  }
}

export function makeEnv(extra = {}) {
  return { STORE: new MemoryKV(), ADMIN_KEY: 'test-admin-key', RESEND_API_KEY: 're_test', ...extra };
}

export const CUSTOMER = { name: 'Jane Agent', agency: 'Jane Agency LLC', phone: '(312) 555-0142', email: 'jane@example.com', states: ['TX', 'FL'] };
export const CB = { mention_agency: 'Jane Agency', delivery: 'csv' };
export const LT = { primary_phone: '2145550199', hours: 'business', timezone: 'central' };
export const PRE = { carriers: ['aetna', 'transamerica'] };

export function req(url, init = {}) {
  return new Request(`https://callnexai.com${url}`, init);
}
export function jsonReq(url, body, headers = {}) {
  return req(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
}
