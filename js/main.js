import { profile, stats, experience, education, skills, projects, achievements } from './content.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const tags = (list) => `<div class="tags">${list.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>`;

const renderers = {
  about: () => profile.about.map((p) => `<p>${esc(p)}</p>`).join(''),
  stats: () =>
    stats
      .map((s) => `<div class="stat reveal"><div class="stat__v">${esc(s.value)}</div><p class="stat__l">${esc(s.label)}</p></div>`)
      .join(''),
  experience: () =>
    experience
      .map(
        (j) => `
      <li class="job reveal">
        <div>
          <div class="job__period">${esc(j.period)}</div>
          <div class="job__company">${esc(j.company)}</div>
        </div>
        <div>
          <h3 class="job__role">${esc(j.role)}</h3>
          <ul class="job__points">${j.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          ${tags(j.tags)}
        </div>
      </li>`,
      )
      .join(''),
  education: () =>
    education
      .map(
        (e) => `
      <article class="edu-card reveal">
        <div class="edu-card__top">
          <div class="edu-card__icon">${icon('cap')}</div>
          ${e.grade ? `<span class="edu-card__grade">${esc(e.grade)}</span>` : ''}
        </div>
        <h3>${esc(e.degree)}</h3>
        <p class="edu-card__school">${esc(e.school)}</p>
        <p class="edu-card__period">${esc(e.period)}</p>
        ${tags(e.coursework)}
      </article>`,
      )
      .join(''),
  skills: () =>
    skills
      .map(
        (g) => `
      <div class="skill-group reveal">
        <h3>${esc(g.group)}</h3>
        <ul>${g.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>`,
      )
      .join(''),
  projects: () =>
    projects
      .map((p, i) => {
        const featured = i === 0 && p.image;
        const external = p.link && /^https?:/.test(p.link);
        const link = p.link
          ? `<a class="project__link" href="${esc(p.link)}"${external ? ' target="_blank" rel="noopener"' : ''}>${esc(p.linkLabel)} ${icon(external ? 'external' : 'arrow')}</a>`
          : `<span class="project__link project__link--muted">Internal work, not public</span>`;
        return `
      <article class="project reveal${featured ? ' project--featured' : ''}">
        ${featured ? `<a class="project__media" href="${esc(p.link)}" aria-label="${esc(p.linkLabel)}"><img src="${esc(p.image)}" alt="Screenshot of the Hilmi Village RPG" loading="lazy" /></a>` : ''}
        <div class="project__body">
          <span class="project__kind">${esc(p.kind)}</span>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.desc)}</p>
          ${tags(p.tags)}
          ${link}
        </div>
      </article>`;
      })
      .join(''),
  achievements: () =>
    achievements
      .map(
        (a) => `
      <article class="award reveal">
        <div class="award__icon">${icon('award')}</div>
        <div><h3>${esc(a.title)}</h3><p>${esc(a.desc)}</p></div>
        <div class="award__meta">${esc(a.meta)}</div>
      </article>`,
      )
      .join(''),
};

document.querySelectorAll('[data-list]').forEach((el) => {
  const r = renderers[el.dataset.list];
  if (r) el.innerHTML = r();
});
document.querySelectorAll('[data-bind]').forEach((el) => {
  el.textContent = profile[el.dataset.bind] ?? '';
});
const hrefs = { github: profile.github, linkedin: profile.linkedin, mailto: `mailto:${profile.email}` };
document.querySelectorAll('[data-href]').forEach((a) => {
  a.href = hrefs[a.dataset.href];
  if (a.dataset.href !== 'mailto') {
    a.target = '_blank';
    a.rel = 'noopener';
  }
});
document.getElementById('year').textContent = new Date().getFullYear();

// Nav: scrolled state, mobile menu, active section
const nav = document.querySelector('.nav');
const links = document.getElementById('nav-links');
const toggle = document.getElementById('nav-toggle');
const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const setMenu = (open) => {
  links.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  toggle.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
};
toggle.addEventListener('click', () => setMenu(!links.classList.contains('is-open')));
links.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
document.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

const navLinks = [...links.querySelectorAll('a[href^="#"]')];
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${en.target.id}`));
    });
  },
  { rootMargin: '-45% 0px -50% 0px' },
);
['about', 'experience', 'education', 'skills', 'projects', 'achievements', 'contact'].forEach((id) => {
  const s = document.getElementById(id);
  if (s) sectionObserver.observe(s);
});

// Reveal on scroll
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        revealObserver.unobserve(en.target);
      }
    });
  },
  { rootMargin: '0px 0px -8% 0px' },
);
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${Math.min(i % 4, 3) * 70}ms`;
  revealObserver.observe(el);
});

// Copy email
const note = document.getElementById('copy-note');
document.getElementById('copy-email').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(profile.email);
    note.textContent = 'Copied';
  } catch {
    note.textContent = profile.email;
  }
  setTimeout(() => (note.textContent = ''), 2200);
});

// Contact form: composes an email in the visitor's mail app (static hosting, no backend)
const form = document.getElementById('contact-form');
const formNote = document.getElementById('form-note');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  let ok = true;
  [...form.elements].forEach((f) => {
    if (!f.name) return;
    const valid = f.checkValidity() && f.value.trim() !== '';
    f.setAttribute('aria-invalid', String(!valid));
    if (!valid) ok = false;
  });
  if (!ok) {
    formNote.textContent = 'Please fill in every field with a valid email address.';
    formNote.classList.add('is-error');
    return;
  }
  formNote.classList.remove('is-error');
  formNote.textContent = 'Opening your email app...';
  const d = Object.fromEntries(new FormData(form));
  const subject = encodeURIComponent(`Portfolio enquiry from ${d.name}`);
  const body = encodeURIComponent(`${d.message}\n\n${d.name}\n${d.email}`);
  window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
});
form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
