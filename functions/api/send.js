/*
 * POST /api/send - appointment form + Nexa chat leads.
 * name + valid email required, honeypot "website", per-IP rate limit, saved in KV (appt:<id>), email to the team.
 */
import { CATALOG } from '../_lib/data.js';
import { json, clean, cleanMultiline, validEmail, readBody, sameOrigin, rateLimit, saveAppt, randomId, logError, notifyTeam, fromEmail } from '../_lib/core.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ ok: false, error: 'Forbidden.' }, 403);
  const body = await readBody(request);
  if (body.error) return json({ ok: false, error: body.error }, body.status);
  const f = body.fields;

  // Spam trap: real visitors never fill this hidden field. Pretend success.
  if (clean(f.website) !== '') return json({ ok: true });
  if (!(await rateLimit(env, request, 'send', 6))) return json({ ok: false, error: 'Too many requests. Please wait a minute and try again.' }, 429);

  const name = clean(f.name, 120), company = clean(f.company, 160), email = String(f.email ?? '').trim();
  const phone = clean(f.phone, 60), service = clean(f.service, 80), date = clean(f.date, 20);
  const message = cleanMultiline(f.message), source = clean(f.source || 'website form', 40), pkgId = clean(f.package, 40);
  if (!name || !validEmail(email)) return json({ ok: false, error: 'Please enter your name and a valid email address.' }, 400);

  // Readable package line from the server catalog (never from the browser).
  let pkg = '';
  if (pkgId) {
    const [pid, tier] = pkgId.split(':');
    const p = CATALOG[pid];
    if (p?.quote) pkg = `${p.name} - custom quote requested`;
    else if (p?.tiers?.[tier]) {
      const t = p.tiers[tier], unit = t.total / t.qty;
      pkg = `${p.name} - ${t.name} (${t.qty} ${p.label}, total $${t.total.toLocaleString('en-US')}, $${Number.isInteger(unit) ? unit : unit.toFixed(2)} per ${p.unit})`;
    }
  }

  const text = 'A new request was submitted on CallNexAI.com.\n\n'
    + `Source: ${source}\nName: ${name}\nCompany: ${company || 'Not provided'}\nEmail: ${email}\n`
    + `Phone / WhatsApp: ${phone || 'Not provided'}\nInterested in: ${service || 'Not selected'}\n`
    + `Package selected: ${pkg || 'None selected'}\nPreferred date: ${date || 'Not provided'}\n\n`
    + `Message:\n${message || 'No message provided'}\n`;

  // Saved as an appointment request for the admin portal (/admin?tab=appointments). Status starts as "new".
  const created = new Date().toISOString();
  const appt = { id: `${created}-${randomId(6)}`, created, status: 'new', source, name, company, email, phone, service, package: pkg, date, message };
  const saved = await saveAppt(env, appt).catch(() => false);
  const sent = await notifyTeam(env, `New CallNexAI Request (${source})`, text, email);
  if (sent.why) await logError(env, `send: ${sent.why}`);
  if (sent.ok || saved) return json({ ok: true });
  return json({ ok: false, error: `We could not send your request. Please email us directly at ${fromEmail(env)}.` }, 500);
}

export function onRequest() {
  return json({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
}
