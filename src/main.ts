import './styles/main.css';
import { initHeader } from './scripts/header';
import { initMobileMenu } from './scripts/mobile-menu';
import { initReveal } from './scripts/reveal';
import { initProjectFilter } from './scripts/project-filter';

initHeader();
initMobileMenu();
initReveal();
initProjectFilter();

// The build writes the current year; this keeps the copyright right if the year turns before the next deploy.
document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));

// The contact form script is only downloaded on pages that have the form.
if (document.querySelector('[data-contact-form]')) {
  import('./scripts/contact-form').then((m) => m.initContactForm());
}
