const root = document.documentElement;
const header = document.querySelector('.site-header');
const nav = document.getElementById('primary-nav');
const controls = document.querySelector('.nav-actions');
const menuButton = document.querySelector('.menu-toggle');
const themeButton = document.querySelector('.theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');
const backToTop = document.getElementById('back-to-top');
const progressBar = document.getElementById('progress-bar');

const mobile = matchMedia('(max-width: 900px)');
const darkMode = matchMedia('(prefers-color-scheme: dark)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function updateTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : darkMode.matches;
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
  themeColor.content = getComputedStyle(root).getPropertyValue('--bg').trim();
}

themeButton.addEventListener('click', () => {
  const theme = themeButton.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark';
  root.dataset.theme = theme;
  updateTheme();

  try {
    localStorage.setItem('theme', theme);
  } catch {
    // Keep the selection for this page when storage is blocked.
  }
});

darkMode.addEventListener('change', updateTheme);

function menuIsOpen() {
  return menuButton.getAttribute('aria-expanded') === 'true';
}

function setMenu(open) {
  const label = open ? 'Close menu' : 'Open menu';
  menuButton.title = label;
  menuButton.setAttribute('aria-label', label);
  menuButton.setAttribute('aria-expanded', String(open));
  nav.inert = mobile.matches && !open;
  nav.classList.toggle('is-open', open);
}

function arrangeNavigation() {
  const wasInMenu = nav.contains(document.activeElement);
  // On phones the menu links must follow the toggle in the tab order.
  if (mobile.matches) controls.after(nav);
  else controls.before(nav);

  setMenu(false);
  if (mobile.matches && wasInMenu) menuButton.focus();
}

menuButton.addEventListener('click', () => setMenu(!menuIsOpen()));
mobile.addEventListener('change', arrangeNavigation);

nav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || !menuIsOpen()) return;
  const target = document.getElementById(link.hash.slice(1));
  setMenu(false);
  (target || menuButton).focus({ preventScroll: true });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuIsOpen()) {
    event.preventDefault();
    setMenu(false);
    menuButton.focus();
  }
});

document.addEventListener('click', (event) => {
  if (!menuIsOpen() || nav.contains(event.target) || menuButton.contains(event.target)) return;
  const restoreFocus = nav.contains(document.activeElement);
  setMenu(false);
  if (restoreFocus) menuButton.focus();
});

header.addEventListener('focusout', ({ relatedTarget }) => {
  if (menuIsOpen() && relatedTarget && !header.contains(relatedTarget)) setMenu(false);
});

const sections = Array.from(nav.querySelectorAll('a[href^="#"]'), (link) => ({
  link,
  section: document.getElementById(link.hash.slice(1)),
}));

function currentSection(headerHeight, atBottom) {
  // Background and Contact can share the last scroll position on tall screens.
  if (atBottom) {
    const target = document.getElementById(location.hash.slice(1))?.closest('section');
    if (target?.id === 'background' && target.getBoundingClientRect().top >= headerHeight - 1) {
      return target;
    }
    return sections.at(-1).section;
  }

  let active = null;
  for (const { section } of sections) {
    if (section.getBoundingClientRect().top <= headerHeight + 80) active = section;
  }
  return active;
}

let framePending = false;

function updateScroll() {
  framePending = false;
  const headerHeight = Math.ceil(header.getBoundingClientRect().height);
  const maxScroll = root.scrollHeight - window.innerHeight;
  const active = currentSection(headerHeight, maxScroll > 0 && window.scrollY >= maxScroll - 4);
  const progress = maxScroll > 0 ? Math.max(0, Math.min(1, window.scrollY / maxScroll)) : 0;

  if (root.style.getPropertyValue('--header-height') !== headerHeight + 'px') {
    root.style.setProperty('--header-height', headerHeight + 'px');
  }
  for (const { link, section } of sections) {
    if (section === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  progressBar.style.transform = 'scaleX(' + progress + ')';
  backToTop.hidden = window.scrollY < 600;
}

function scheduleUpdate() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(updateScroll);
}

backToTop.addEventListener('click', () => {
  document.querySelector('.brand').focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
});

window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', scheduleUpdate);
window.addEventListener('hashchange', scheduleUpdate);
if ('ResizeObserver' in window) new ResizeObserver(scheduleUpdate).observe(document.body);

const initialHash = location.hash;
window.addEventListener('load', async () => {
  await document.fonts?.ready;
  if (initialHash && location.hash === initialHash) {
    document.getElementById(initialHash.slice(1))?.scrollIntoView({ block: 'start' });
  }
  scheduleUpdate();
});

root.classList.add('js');
arrangeNavigation();
updateTheme();
updateScroll();
