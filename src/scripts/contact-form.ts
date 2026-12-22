/**
 * Contact form: client-side validation + submission to the Vercel Function at /api/contact (api/contact.ts).
 *
 * Honesty rule: the success message is shown ONLY when the server confirms the inquiry was sent.
 * If the function is missing or not yet configured, the visitor is told plainly and given the phone number.
 */

import { phone, phoneLink } from '../data/site.json';

const PHONE_LINK = `<a class="font-semibold underline underline-offset-4" href="tel:${phoneLink}">${phone}</a>`;
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

type Rule = { test: (v: string) => boolean; message: string };

const rules: Record<string, Rule[]> = {
  name: [{ test: (v) => v.trim().length >= 2, message: 'Please enter your name.' }],
  phone: [
    {
      test: (v) => v.replace(/\D/g, '').length >= 10,
      message: 'Please enter a phone number we can reach you on, including area code.',
    },
  ],
  email: [
    { test: (v) => v.trim().length > 0, message: 'Please enter your email address.' },
    { test: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), message: 'Please enter a valid email address, like name@example.com.' },
  ],
  address: [{ test: (v) => v.trim().length >= 5, message: 'Please enter the project address.' }],
  message: [
    {
      test: (v) => v.trim().length >= 20,
      message: 'Please tell us a little more about the project (at least 20 characters).',
    },
  ],
};
const groups: Record<string, string> = {
  projectType: 'Please choose what you’d like to do.',
  stage: 'Please choose where you are in the process.',
};

export function initContactForm(): void {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  const alertBox = document.querySelector<HTMLElement>('[data-form-alert]');
  if (!form || !alertBox) return;

  const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const submitLabel = form.querySelector<HTMLElement>('[data-submit-label]')!;
  const touched = new Set<string>();

  prefillFromQuery(form);
  if (TURNSTILE_SITE_KEY) loadTurnstile(form, TURNSTILE_SITE_KEY);

  const setError = (name: string, message: string) => {
    const err = form.querySelector<HTMLElement>(`#${name}-error`);
    const field = form.elements.namedItem(name);
    const target =
      field instanceof RadioNodeList
        ? (form.querySelector<HTMLElement>(`input[name="${name}"]`)?.closest('fieldset') ?? null)
        : (field as HTMLElement | null);
    if (err) err.textContent = message;
    target?.setAttribute('aria-invalid', message ? 'true' : 'false');
  };

  const validateField = (name: string): boolean => {
    if (name in groups) {
      const ok = !!form.querySelector(`input[name="${name}"]:checked`);
      setError(name, ok ? '' : groups[name]);
      return ok;
    }
    const el = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
    if (!el) return true;
    const failed = rules[name]?.find((r) => !r.test(el.value));
    setError(name, failed ? failed.message : '');
    return !failed;
  };

  // Validate on blur once a field has been visited; re-validate as the visitor fixes it.
  for (const name of Object.keys(rules)) {
    const el = form.elements.namedItem(name) as HTMLElement | null;
    el?.addEventListener('blur', () => {
      touched.add(name);
      validateField(name);
    });
    el?.addEventListener('input', () => {
      if (touched.has(name)) validateField(name);
    });
  }
  for (const name of Object.keys(groups)) {
    form.querySelectorAll(`input[name="${name}"]`).forEach((r) => r.addEventListener('change', () => validateField(name)));
  }

  const showAlert = (tone: 'error' | 'success', html: string, focus = true) => {
    alertBox.innerHTML = `<div class="form-alert" data-tone="${tone}" role="${tone === 'error' ? 'alert' : 'status'}">${html}</div>`;
    if (focus) alertBox.focus({ preventScroll: false });
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.innerHTML = '';

    const names = [...Object.keys(rules), ...Object.keys(groups)];
    const invalid = names.filter((n) => !validateField(n));
    names.forEach((n) => touched.add(n));
    if (invalid.length) {
      showAlert(
        'error',
        `Please check ${invalid.length === 1 ? 'one field' : `${invalid.length} fields`} below before sending.`,
        false,
      );
      const first = form.querySelector<HTMLElement>('[aria-invalid="true"]');
      (first?.matches('fieldset') ? first.querySelector<HTMLElement>('input') : first)?.focus();
      return;
    }

    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') ?? ''),
      phone: String(data.get('phone') ?? ''),
      email: String(data.get('email') ?? ''),
      contactMethod: String(data.get('contactMethod') ?? ''),
      address: String(data.get('address') ?? ''),
      projectType: String(data.get('projectType') ?? ''),
      stage: String(data.get('stage') ?? ''),
      services: data.getAll('services').map(String),
      message: String(data.get('message') ?? ''),
      company: String(data.get('company') ?? ''), // honeypot
      turnstileToken: String(data.get('cf-turnstile-response') ?? ''),
    };

    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    submitLabel.textContent = 'Sending…';

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; fields?: Record<string, string> };

      if (res.ok && body.ok) {
        form.reset();
        form.hidden = true;
        showAlert(
          'success',
          `<strong class="block font-semibold">Thank you, your inquiry has been sent.</strong>
           We’ll be in touch to arrange a first conversation. If your project is time-sensitive, call us on ${PHONE_LINK}.`,
        );
        return;
      }

      if (body.fields) for (const [name, msg] of Object.entries(body.fields)) setError(name, msg);

      if (res.status === 404 || body.error === 'not_configured') {
        showAlert(
          'error',
          `Online inquiries aren’t connected yet, so your message was <strong>not</strong> sent. Please call us on ${PHONE_LINK}.`,
        );
      } else if (body.error === 'verification_failed') {
        showAlert('error', 'We couldn’t verify the spam check. Please try again, or call us on ' + PHONE_LINK + '.');
      } else if (res.status === 400) {
        showAlert('error', 'Please check the highlighted fields and try again.');
      } else {
        showAlert('error', `Something went wrong and your message was <strong>not</strong> sent. Please try again, or call us on ${PHONE_LINK}.`);
      }
    } catch {
      showAlert('error', `We couldn’t reach the server, so your message was <strong>not</strong> sent. Please check your connection, or call us on ${PHONE_LINK}.`);
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      submitLabel.textContent = 'Send Project Inquiry';
      if (window.turnstile) window.turnstile.reset();
    }
  });
}

/** /contact/?service=permits&stage=plans pre-selects choices (used by links across the site). */
function prefillFromQuery(form: HTMLFormElement): void {
  const params = new URLSearchParams(window.location.search);
  const service = params.get('service');
  const stage = params.get('stage');
  if (service) {
    const box = form.querySelector<HTMLInputElement>(`input[name="services"][value="${CSS.escape(service)}"]`);
    if (box) box.checked = true;
  }
  if (stage) {
    const radio = form.querySelector<HTMLInputElement>(`input[name="stage"][value="${CSS.escape(stage)}"]`);
    if (radio) radio.checked = true;
  }
}

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => void; reset: () => void };
  }
}

function loadTurnstile(form: HTMLFormElement, sitekey: string): void {
  const mount = form.querySelector<HTMLElement>('[data-turnstile]');
  if (!mount) return;
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  s.async = true;
  s.onload = () => window.turnstile?.render(mount, { sitekey, theme: 'light', appearance: 'interaction-only' });
  document.head.append(s);
}
