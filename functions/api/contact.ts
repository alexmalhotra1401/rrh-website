/**
 * Cloudflare Pages Function: POST /api/contact
 *
 * Receives the contact form, validates it again on the server, checks the honeypot and
 * (optionally) Cloudflare Turnstile, then emails the inquiry to the company.
 *
 * Email delivery, first one configured wins:
 *   1. Cloudflare Email Service: a `send_email` binding named EMAIL (see wrangler.toml.example)
 *   2. Resend: RESEND_API_KEY secret
 * If neither is configured the function answers 503 { error: "not_configured" } and the page
 * tells the visitor to call. It never pretends the message was sent.
 *
 * Environment (Pages → Settings → Variables and Secrets):
 *   CONTACT_TO_EMAIL     inbox that receives inquiries                     (required)
 *   CONTACT_FROM_EMAIL   sender on your onboarded/verified domain          (required)
 *   TURNSTILE_SECRET_KEY Turnstile secret; when set, a valid token is required
 *   RESEND_API_KEY       only if using Resend
 */

interface EmailBinding {
  send(message: {
    to: string;
    from: string;
    subject: string;
    text?: string;
    html?: string;
    replyTo?: string;
  }): Promise<{ messageId?: string }>;
}

interface Env {
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  EMAIL?: EmailBinding;
}

interface Context {
  request: Request;
  env: Env;
}

type Inquiry = {
  name: string;
  phone: string;
  email: string;
  contactMethod: string;
  address: string;
  projectType: string;
  stage: string;
  services: string[];
  message: string;
  company: string;
  turnstileToken: string;
};

const LABELS: Record<string, string> = {
  'new-home': 'Build a new home',
  addition: 'Add living space',
  remodel: 'Remodel',
  'not-sure': 'Not sure yet',
  idea: 'I have an idea',
  plans: 'I already have plans',
  ready: 'Ready to build (approved plans)',
  'residential-construction': 'Residential construction',
  'construction-consulting': 'Construction consulting',
  'architectural-design': 'Architectural design & construction drawings',
  permits: 'Permit preparation & coordination',
  phone: 'Phone',
  email: 'Email',
  either: 'Either',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function validate(raw: Record<string, unknown>): { data: Inquiry; fields: Record<string, string> } {
  const data: Inquiry = {
    name: str(raw.name, 120),
    phone: str(raw.phone, 40),
    email: str(raw.email, 200),
    contactMethod: str(raw.contactMethod, 20),
    address: str(raw.address, 240),
    projectType: str(raw.projectType, 20),
    stage: str(raw.stage, 20),
    services: Array.isArray(raw.services) ? raw.services.map((s) => str(s, 40)).filter((s) => s in LABELS).slice(0, 4) : [],
    message: str(raw.message, 4000),
    company: str(raw.company, 200),
    turnstileToken: str(raw.turnstileToken, 4096),
  };
  const fields: Record<string, string> = {};
  if (data.name.length < 2) fields.name = 'Please enter your name.';
  if (data.phone.replace(/\D/g, '').length < 10) fields.phone = 'Please enter a phone number including area code.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) fields.email = 'Please enter a valid email address.';
  if (data.address.length < 5) fields.address = 'Please enter the project address.';
  if (!['new-home', 'addition', 'remodel', 'not-sure'].includes(data.projectType)) fields.projectType = 'Please choose what you’d like to do.';
  if (!['idea', 'plans', 'ready'].includes(data.stage)) fields.stage = 'Please choose where you are in the process.';
  if (data.message.length < 20) fields.message = 'Please tell us a little more about the project.';
  return { data, fields };
}

async function verifyTurnstile(secret: string, token: string, ip: string | null): Promise<boolean> {
  if (!token) return false;
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const out = (await res.json().catch(() => ({}))) as { success?: boolean };
  return out.success === true;
}

function compose(d: Inquiry) {
  const rows: [string, string][] = [
    ['Name', d.name],
    ['Phone', d.phone],
    ['Email', d.email],
    ['Preferred contact', LABELS[d.contactMethod] ?? '-'],
    ['Project address', d.address],
    ['Project', LABELS[d.projectType] ?? d.projectType],
    ['Stage', LABELS[d.stage] ?? d.stage],
    ['Services', d.services.map((s) => LABELS[s]).join(', ') || '-'],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nMessage:\n${d.message}\n`;
  const html =
    `<h2 style="font-family:Georgia,serif;font-weight:400">New project inquiry</h2><table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">` +
    rows.map(([k, v]) => `<tr><td style="color:#625f59;vertical-align:top">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('') +
    `</table><p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${esc(d.message)}</p>`;
  return { subject: `Project inquiry: ${LABELS[d.projectType] ?? 'New inquiry'} (${d.name.replace(/[\r\n]+/g, ' ')})`, text, html };
}

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  let raw: Record<string, unknown>;
  try {
    raw = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'invalid_request' }, 400);
  }

  const { data, fields } = validate(raw);

  // Honeypot filled → quietly accept without sending (don't teach bots what failed).
  if (data.company) return json({ ok: true });

  if (Object.keys(fields).length) return json({ ok: false, error: 'invalid_fields', fields }, 400);

  const to = env.CONTACT_TO_EMAIL;
  const from = env.CONTACT_FROM_EMAIL;
  if (!to || !from || (!env.EMAIL && !env.RESEND_API_KEY)) {
    return json({ ok: false, error: 'not_configured' }, 503);
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const ok = await verifyTurnstile(env.TURNSTILE_SECRET_KEY, data.turnstileToken, request.headers.get('CF-Connecting-IP'));
    if (!ok) return json({ ok: false, error: 'verification_failed' }, 400);
  }

  const mail = compose(data);
  try {
    if (env.EMAIL) {
      await env.EMAIL.send({ to, from, subject: mail.subject, text: mail.text, html: mail.html, replyTo: data.email });
    } else {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to: [to], subject: mail.subject, text: mail.text, html: mail.html, reply_to: data.email }),
      });
      if (!res.ok) throw new Error(`Resend responded ${res.status}`);
    }
  } catch (err) {
    console.error('contact: email delivery failed', err);
    return json({ ok: false, error: 'send_failed' }, 502);
  }

  return json({ ok: true });
}

/** Anything other than POST. */
export const onRequest = (): Response => json({ ok: false, error: 'method_not_allowed' }, 405);
