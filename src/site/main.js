import './style.css';
import { profile, stats, experience, education, skills, projects, achievements } from '../shared/content.js';
import { installTheme, iconURL } from './pixel.js';
import { Scene } from './scene.js';
import { makeBuilding } from '../shared/art.js';

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const props = installTheme();

/* ------------------------------------------------------------------ */
/* Skill metadata (abbreviation, colour, short description)            */
/* ------------------------------------------------------------------ */
const SKILL_META = {
  JavaScript: ['JS', '#d9a520', 'The language of the web. This site and its RPG are written in it.'],
  Python: ['PY', '#3d6fb6', 'Scripting, automation and data work.'],
  Java: ['JAV', '#d9534a', 'Strongly typed and object-oriented.'],
  'C#': ['C#', '#7a52a3', 'Typed, versatile language for apps and tools.'],
  'C++': ['C++', '#3d5ca6', 'Close to the metal, great for understanding how software really works.'],
  PHP: ['PHP', '#6b6fb5', 'Server-side scripting that powers much of the web.'],
  SQL: ['SQL', '#2f8f86', 'Querying, updating and shaping relational data.'],
  HTML: ['HTML', '#e07b3c', 'Structure and meaning for every page.'],
  CSS: ['CSS', '#3d8fd6', 'Layout, colour and motion, including every pixel border on this page.'],
  React: ['JSX', '#2f9fbf', 'Component-based UI library.'],
  'Tailwind CSS': ['TW', '#2b9a9a', 'Utility-first styling for building interfaces quickly.'],
  PostgreSQL: ['PG', '#3d6a9c', 'Relational database for production data.'],
  DBeaver: ['DB', '#8a5a34', 'Database tool for inspecting and editing data.'],
  'Data structures': ['DS', '#4f9a47', 'The foundation for writing efficient code.'],
  Git: ['GIT', '#e05a3a', 'Version control for every project.'],
  n8n: ['N8N', '#d14f7a', 'Workflow automation for connecting services together.'],
  'OpenAI Assistants API': ['AI', '#2f8f6f', 'Building assistants that answer and draft responses.'],
  'UI/UX design': ['UX', '#b05ac0', 'Designing interfaces that are clear and pleasant to use.'],
};
const metaFor = (name) => SKILL_META[name] || [name.slice(0, 3).toUpperCase(), '#7a6a8a', ''];

// Where has a skill been used? Scan experience and project text.
function usedIn(name) {
  const re = new RegExp(`(^|[^a-z0-9+#])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9+#])`, 'i');
  const out = [];
  for (const j of experience) if (re.test([j.role, ...j.points, ...j.tags].join(' | '))) out.push(j.company);
  for (const p of projects) if (re.test([p.desc, ...p.tags].join(' | '))) out.push(p.title);
  return [...new Set(out)];
}

/* ------------------------------------------------------------------ */
/* Render sections                                                     */
/* ------------------------------------------------------------------ */
const STAT_COLORS = ['var(--teal)', 'var(--red)', 'var(--purple)', 'var(--orange)'];
const QUEST_STYLE = [
  ['case', 'var(--red)'],
  ['hammer', 'var(--orange)'],
];
const PROJECT_STYLE = { Featured: ['star', 'var(--orange)'], Web: ['frame', 'var(--teal)'], Automation: ['gem', 'var(--purple)'] };
const loot = (list, color) => `<div class="loot">${list.map((t) => `<span class="item" style="--c:${color}">${esc(t)}</span>`).join('')}</div>`;

const renderers = {
  about: () => profile.about.map((p) => `<p>${esc(p)}</p>`).join(''),
  stats: () =>
    stats.map((s, i) => `<div class="stat" style="--c:${STAT_COLORS[i % 4]}"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join(''),
  experience: () =>
    experience
      .map((j, i) => {
        const [icon, c] = QUEST_STYLE[i % QUEST_STYLE.length];
        return `
      <li class="quest panel pop">
        <img class="quest__icon" style="--c:${c}" src="${iconURL(icon, '#fdf6e3', 6)}" alt="" />
        <div>
          <div class="quest__head">
            <div><h3>${esc(j.role)}</h3><p class="quest__giver">${esc(j.company)}</p></div>
            <div class="quest__meta"><span class="period">${esc(j.period)}</span><span class="stamp">Complete</span></div>
          </div>
          <p class="label">Objectives</p>
          <ul class="objectives">${j.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          <p class="label">Loot</p>
          ${loot(j.tags, c)}
        </div>
      </li>`;
      })
      .join(''),
  education: () =>
    education
      .map(
        (e, i) => `
      <article class="school panel pop">
        <div class="school__scene" data-school="${i}">${e.grade ? `<span class="grade">${esc(e.grade)}</span>` : ''}</div>
        <div class="school__body">
          <h3>${esc(e.degree)}</h3>
          <p>${esc(e.school)}</p>
          <p class="label">${esc(e.period)}</p>
          ${loot(e.coursework, i ? 'var(--orange)' : 'var(--navy)')}
        </div>
      </article>`,
      )
      .join(''),
  projects: () =>
    projects
      .map((p, i) => {
        const [icon, c] = PROJECT_STYLE[p.kind] || ['frame', 'var(--teal)'];
        const external = p.link && /^https?:/.test(p.link);
        const cta = p.link
          ? `<div class="project__cta"><a class="pbtn pbtn--sm${i === 0 ? ' pbtn--gold' : ''}" href="${esc(p.link)}"${external ? ' target="_blank" rel="noopener"' : ''}>${esc(p.linkLabel)} <img src="${iconURL('arrow', '#1d1828', 2)}" alt="" width="14" height="10" /></a></div>`
          : `<p class="project__private">Internal work, not public</p>`;
        const featured = i === 0 && p.image;
        return `
      <article class="project panel pop${featured ? ' project--featured' : ''}" style="--c:${c}">
        ${
          featured
            ? `<a class="screen" href="${esc(p.link)}" aria-label="Play Hilmi Village">
                 <img src="${esc(p.image)}" alt="Screenshot of the Hilmi Village RPG" loading="lazy" width="1200" height="720" />
                 <span class="screen__start">Press start</span>
                 <span class="screen__leds"><i></i>Power</span>
               </a>`
            : `<div class="project__strip"></div>`
        }
        <div class="project__body">
          <span class="project__kind"><img src="${iconURL(icon, getComputedStyle(document.documentElement).getPropertyValue(c.slice(4, -1)).trim() || '#1d1828', 2)}" alt="" width="14" height="14" />${esc(p.kind)}</span>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.desc)}</p>
          ${loot(p.tags, c)}
          ${cta}
        </div>
      </article>`;
      })
      .join(''),
  achievements: () =>
    achievements
      .map(
        (a) => `
      <article class="trophy panel pop">
        <div class="trophy__art">
          <img src="${iconURL('trophy', '#f4c14f', 8)}" alt="" />
          <span class="spark" style="left:16px;top:18px"></span>
          <span class="spark" style="right:18px;top:30px;animation-delay:.5s"></span>
          <span class="spark" style="left:26px;bottom:16px;animation-delay:1s"></span>
        </div>
        <div><h3>${esc(a.title)}</h3><p>${esc(a.desc)}</p></div>
        <div class="trophy__meta">${esc(a.meta)}</div>
      </article>`,
      )
      .join(''),
};

document.querySelectorAll('[data-list]').forEach((el) => {
  const r = renderers[el.dataset.list];
  if (r) el.innerHTML = r();
});
document.querySelectorAll('[data-bind]').forEach((el) => (el.textContent = profile[el.dataset.bind] ?? ''));
const hrefs = { github: profile.github, linkedin: profile.linkedin, mailto: `mailto:${profile.email}` };
document.querySelectorAll('[data-href]').forEach((a) => {
  a.href = hrefs[a.dataset.href];
  if (a.dataset.href !== 'mailto') {
    a.target = '_blank';
    a.rel = 'noopener';
  }
});
$('year').textContent = new Date().getFullYear();

// School buildings
const SCHOOL_DEFS = [
  { w: 9, h: 5, roof: 'navy', wall: 'stone', icon: 'cap', gable: true },
  { w: 7, h: 5, roof: 'slate', wall: 'stone', icon: 'hammer', chimney: false },
];
document.querySelectorAll('[data-school]').forEach((el) => {
  const b = makeBuilding(SCHOOL_DEFS[Number(el.dataset.school)] || SCHOOL_DEFS[0]);
  const c = b.img;
  c.style.width = `${c.width * 2}px`;
  c.style.height = `${c.height * 2}px`;
  el.appendChild(c);
});

// Mailbox
const mb = $('mailbox');
mb.getContext('2d').drawImage(props.mailbox, 0, 0);

/* ------------------------------------------------------------------ */
/* Inventory                                                           */
/* ------------------------------------------------------------------ */
const allItems = skills.flatMap((g) => g.items.map((name) => ({ name, group: g.group })));
const tabs = ['All', ...skills.map((g) => g.group)];
const tabsEl = $('skill-tabs');
tabsEl.innerHTML = tabs
  .map((t, i) => `<button class="tab" role="tab" type="button" aria-selected="${i === 0}" data-tab="${esc(t)}">${esc(t)} <small>${t === 'All' ? allItems.length : skills.find((g) => g.group === t).items.length}</small></button>`)
  .join('');
$('slots').innerHTML = allItems
  .map((it, i) => {
    const [ab, col] = metaFor(it.name);
    return `<li><button class="slot" type="button" data-i="${i}" data-group="${esc(it.group)}" aria-label="${esc(it.name)}"><span class="gem" style="--c:${col}">${esc(ab)}</span><span class="slot__name">${esc(it.name)}</span></button></li>`;
  })
  .join('');
const card = $('itemcard');
function selectItem(i) {
  const it = allItems[i];
  const [ab, col, desc] = metaFor(it.name);
  const used = usedIn(it.name);
  document.querySelectorAll('.slot').forEach((s) => s.classList.toggle('is-selected', Number(s.dataset.i) === i));
  card.innerHTML = `
    <span class="gem" style="--c:${col}">${esc(ab)}</span>
    <h3>${esc(it.name)}</h3>
    <p class="type">${esc(it.group)}</p>
    ${desc ? `<p>${esc(desc)}</p>` : ''}
    ${used.length ? `<p class="type" style="margin-top:16px">Used in</p><ul>${used.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>` : ''}`;
}
$('slots').addEventListener('click', (e) => {
  const s = e.target.closest('.slot');
  if (s) selectItem(Number(s.dataset.i));
});
$('slots').addEventListener('mouseover', (e) => {
  const s = e.target.closest('.slot');
  if (s && matchMedia('(hover: hover)').matches) selectItem(Number(s.dataset.i));
});
$('slots').addEventListener('focusin', (e) => {
  const s = e.target.closest('.slot');
  if (s) selectItem(Number(s.dataset.i));
});
tabsEl.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (!t) return;
  tabsEl.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', String(b === t)));
  let first = -1;
  document.querySelectorAll('.slot').forEach((s) => {
    const show = t.dataset.tab === 'All' || s.dataset.group === t.dataset.tab;
    s.classList.toggle('is-hidden', !show);
    s.classList.remove('is-new');
    if (show) {
      void s.offsetWidth;
      s.classList.add('is-new');
      if (first < 0) first = Number(s.dataset.i);
    }
  });
  if (first >= 0) selectItem(first);
});
selectItem(0);

/* ------------------------------------------------------------------ */
/* Hero: title, typewriter, scenes                                     */
/* ------------------------------------------------------------------ */
let delay = 0;
$('title').querySelectorAll(':scope > span').forEach((word) => {
  const text = word.textContent;
  word.textContent = '';
  word.setAttribute('aria-hidden', 'true');
  [...text].forEach((ch) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.textContent = ch;
    s.style.animationDelay = `${delay}ms`;
    delay += 70;
    s.addEventListener('mouseenter', () => {
      s.style.animationDelay = '0ms';
      s.classList.remove('wave');
      void s.offsetWidth;
      s.classList.add('wave');
    });
    word.appendChild(s);
  });
});

const INTRO = "Hi! I'm Hilmi, an IT graduate from UiTM. I build full stack apps, wrangle databases and automate the boring stuff. Have a look around, or explore my village.";
const typer = $('typer');
$('ghost').textContent = INTRO;
const intro = $('intro');
function type() {
  if (reduced) {
    typer.textContent = INTRO;
    intro.classList.add('is-done');
    return;
  }
  let i = 0;
  const step = () => {
    i += 1;
    typer.textContent = INTRO.slice(0, i);
    if (i < INTRO.length) setTimeout(step, INTRO[i - 1] === '.' || INTRO[i - 1] === ',' ? 220 : 28);
    else intro.classList.add('is-done');
  };
  setTimeout(step, 900);
  intro.addEventListener('click', () => {
    i = INTRO.length - 1;
  });
}
type();

const speech = $('speech');
let speechTimer = 0;
let speechRAF = 0;
function showSpeech(scene) {
  return (ch) => {
    $('speech-name').textContent = ch.name;
    $('speech-text').textContent = ch.line;
    speech.hidden = false;
    speech.style.animation = 'none';
    void speech.offsetWidth;
    speech.style.animation = '';
    cancelAnimationFrame(speechRAF);
    const follow = () => {
      const p = scene.screenPos(ch);
      const w = speech.offsetWidth;
      const x = Math.max(8, Math.min(window.innerWidth - w - 8, p.x - w / 2));
      speech.style.transform = `translate(${Math.round(x)}px, ${Math.round(p.y - speech.offsetHeight - 16)}px)`;
      speechRAF = requestAnimationFrame(follow);
    };
    follow();
    clearTimeout(speechTimer);
    speechTimer = setTimeout(() => {
      speech.hidden = true;
      cancelAnimationFrame(speechRAF);
    }, 3200);
  };
}

const scenes = [];
const heroScene = new Scene($('hero-scene'), {
  rows: 5,
  path: true,
  buildings: true,
  birds: true,
  seed: 11,
  sunX: 0.86,
  minX: (W) => (W > 330 ? 0.56 : 0.04),
  walkers: [
    { key: 'player', dir: 'right', speed: 20, name: 'Hilmi', line: "That's me! Well, a smaller and squarer me." },
    { key: 'guide', dir: 'left', speed: 13, name: 'Mak Long', line: 'Have you tried the RPG yet? The whole village is in there.' },
    { key: 'kid', dir: 'right', speed: 30, name: 'Adik', line: "I'm faster than you! ... Probably." },
    { key: 'smith', dir: 'left', speed: 11, name: 'Rahman', line: 'Hilmi cut support response time by 40%. Fine craftsmanship.' },
  ],
  onTalk: (...a) => showSpeech(heroScene)(...a),
});
const footScene = new Scene($('footer-scene'), {
  rows: 3,
  path: false,
  buildings: false,
  birds: true,
  seed: 3,
  sunX: 0.12,
  minX: () => 0,
  walkers: [
    { key: 'curator', dir: 'right', speed: 12, name: 'Curator Aisyah', line: 'Come back any time. The Gallery is always open.' },
    { key: 'scholar', dir: 'left', speed: 9, name: 'Professor Lim', line: 'Remember: Dean\'s List, three semesters. I was very proud.' },
  ],
  onTalk: (...a) => showSpeech(footScene)(...a),
});
scenes.push(heroScene, footScene);
let rz = 0;
let lastW = window.innerWidth;
window.addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (Math.abs(window.innerWidth - lastW) < 2 && window.innerWidth < 900) return; // ignore mobile URL bar
    lastW = window.innerWidth;
    scenes.forEach((s) => s.resize());
  }, 150);
});

/* ------------------------------------------------------------------ */
/* Day / night                                                         */
/* ------------------------------------------------------------------ */
const themeBtn = $('theme');
function setNight(on, save = true) {
  document.body.classList.toggle('is-night', on);
  scenes.forEach((s) => s.setNight(on));
  themeBtn.setAttribute('aria-label', on ? 'Switch to day' : 'Switch to night');
  themeBtn.querySelector('img').src = iconURL(on ? 'sun' : 'moon', on ? '#c88f22' : '#3d5ca6', 2);
  document.querySelector('meta[name="theme-color"]').content = on ? '#0d1330' : '#5fbcf2';
  if (save) {
    try {
      localStorage.setItem('hh-night', on ? '1' : '0');
    } catch { /* storage unavailable (e.g. private mode): keep defaults */ }
  }
}
let night = false;
try {
  night = localStorage.getItem('hh-night') === '1';
} catch { /* storage unavailable (e.g. private mode): keep defaults */ }
setNight(night, false);
themeBtn.addEventListener('click', () => setNight(!document.body.classList.contains('is-night')));

/* ------------------------------------------------------------------ */
/* Nav, XP bar, level ups                                              */
/* ------------------------------------------------------------------ */
const links = $('nav-links');
const toggle = $('nav-toggle');
const setMenu = (open) => {
  links.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  toggle.querySelector('img').src = iconURL(open ? 'close' : 'menu', '#1d1828', 3);
};
toggle.addEventListener('click', () => setMenu(!links.classList.contains('is-open')));
links.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
document.addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));
document.addEventListener('click', (e) => {
  if (links.classList.contains('is-open') && !e.target.closest('.hud')) setMenu(false);
});

const areas = [{ el: $('home'), name: 'Village Square' }, ...[...document.querySelectorAll('[data-area]')].map((el) => ({ el, name: el.dataset.area }))];
const navLinks = [...links.querySelectorAll('a[href^="#"]')];
const xp = $('xp');
const lv = $('lv');
const areaEl = $('area');
const levelup = $('levelup');
let maxLevel = 0;
let ticking = false;
function onScroll() {
  ticking = false;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  xp.style.width = `${Math.min(100, (window.scrollY / Math.max(1, max)) * 100)}%`;
  let idx = 0;
  areas.forEach((a, i) => {
    if (a.el.getBoundingClientRect().top < window.innerHeight * 0.45) idx = i;
  });
  if (window.scrollY >= max - 4) idx = areas.length - 1;
  lv.textContent = `LV ${idx + 1}`;
  areaEl.textContent = areas[idx].name;
  const id = areas[idx].el.id;
  const navId = id === 'education' ? 'experience' : id === 'achievements' ? 'projects' : id;
  navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${navId}`));
  if (idx > maxLevel) {
    maxLevel = idx;
    levelup.textContent = idx === areas.length - 1 ? 'Max level!' : `Level up! LV ${idx + 1}`;
    levelup.classList.remove('is-on');
    void levelup.offsetWidth;
    levelup.classList.add('is-on');
  }
}
window.addEventListener('scroll', () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(onScroll);
  }
}, { passive: true });
onScroll();

/* ------------------------------------------------------------------ */
/* Reveal                                                              */
/* ------------------------------------------------------------------ */
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      }
    });
  },
  { rootMargin: '0px 0px -10% 0px' },
);
document.querySelectorAll('.pop').forEach((el) => io.observe(el));

/* ------------------------------------------------------------------ */
/* Contact                                                             */
/* ------------------------------------------------------------------ */
const note = $('copy-note');
$('copy-email').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(profile.email);
    note.textContent = 'Copied to clipboard.';
  } catch {
    note.textContent = profile.email;
  }
  setTimeout(() => (note.textContent = ''), 2400);
});

const form = $('contact-form');
const formNote = $('form-note');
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
  formNote.textContent = 'Folding your letter...';
  form.classList.remove('is-sent');
  void form.offsetWidth;
  form.classList.add('is-sent');
  const d = Object.fromEntries(new FormData(form));
  const subject = encodeURIComponent(`Portfolio enquiry from ${d.name}`);
  const body = encodeURIComponent(`${d.message}\n\n${d.name}\n${d.email}`);
  setTimeout(() => {
    formNote.textContent = 'Opening your email app...';
    window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
  }, 600);
});
form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
