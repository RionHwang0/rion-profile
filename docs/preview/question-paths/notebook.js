const reader = document.querySelector('#reader');
const pages = [...reader.querySelectorAll('.chapter')];
const contents = [...reader.querySelectorAll('.contents a')];
const pager = reader.querySelector('.pager');
const previous = pager.querySelector('[data-turn="-1"]');
const next = pager.querySelector('[data-turn="1"]');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let active = -1;
let turn = null;

function pageFor(hash) {
  return pages.findIndex((page) => '#' + page.id === hash);
}

function display(index, animate = false) {
  if (index === active) return;
  const direction = index < active ? -1 : 1;
  turn?.cancel();
  active = index;
  for (const [i, page] of pages.entries()) {
    page.hidden = i !== index;
    if (i === index) contents[i].setAttribute('aria-current', 'page');
    else contents[i].removeAttribute('aria-current');
  }
  previous.disabled = index === 0;
  next.disabled = index === pages.length - 1;
  pager.querySelector('output').textContent = index + 1 + ' / ' + pages.length;
  if (animate && !reduced.matches && pages[index].animate) {
    turn = pages[index].animate(
      [
        {
          opacity: 0.25,
          transform:
            'perspective(1100px) translateX(' +
            direction * 14 +
            'px) rotateY(' +
            direction * 2 +
            'deg)',
          transformOrigin: '50% 30%',
        },
        { opacity: 1, transform: 'none', transformOrigin: '50% 30%' },
      ],
      { duration: 390, easing: 'cubic-bezier(.16,.75,.26,1)' },
    );
  }
}

function openChapter(index, focusPage = true) {
  if (index < 0 || index >= pages.length) return;
  const hash = '#' + pages[index].id;
  if (location.hash !== hash) history.pushState(null, '', hash);
  display(index, true);
  if (focusPage) pages[index].focus({ preventScroll: true });
  reader.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
}

function restoreLocation() {
  const requested = pageFor(location.hash);
  if (requested >= 0) {
    display(requested);
    reader.scrollIntoView({ block: 'start', behavior: 'instant' });
  } else if (!location.hash || location.hash === '#top' || location.hash === '#intro') {
    display(0);
  }
}

document.addEventListener('click', (event) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
    return;
  const link = event.target.closest('.book, .contents a');
  if (!link) return;
  const index = pageFor(link.hash);
  if (index === -1) return;
  event.preventDefault();
  openChapter(index, !link.closest('.contents'));
});

pager.addEventListener('click', (event) => {
  const button = event.target.closest('[data-turn]');
  if (button) openChapter(active + Number(button.dataset.turn));
});

reader.querySelector('.contents').addEventListener('keydown', (event) => {
  const index = contents.indexOf(event.target);
  if (index < 0) return;
  const positions = {
    ArrowLeft: Math.max(0, index - 1),
    ArrowRight: Math.min(pages.length - 1, index + 1),
    Home: 0,
    End: pages.length - 1,
  };
  if (!Object.hasOwn(positions, event.key)) return;
  event.preventDefault();
  const target = positions[event.key];
  contents[target].focus({ preventScroll: true });
  openChapter(target, false);
});

const sheet = reader.querySelector('.pages');
let finger;
sheet.addEventListener(
  'touchstart',
  (event) => {
    finger =
      event.touches.length === 1 && !event.target.closest('a,details,button')
        ? event.changedTouches[0]
        : null;
  },
  { passive: true },
);
sheet.addEventListener('touchcancel', () => {
  finger = null;
});
sheet.addEventListener(
  'touchend',
  (event) => {
    if (!finger) return;
    const start = finger;
    finger = null;
    const end = Array.from(event.changedTouches).find(
      (touch) => touch.identifier === start.identifier,
    );
    if (!end || window.getSelection()?.toString()) return;
    const dx = end.clientX - start.clientX,
      dy = end.clientY - start.clientY;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2)
      openChapter(active + (dx < 0 ? 1 : -1));
  },
  { passive: true },
);

window.addEventListener('hashchange', restoreLocation);
reduced.addEventListener('change', () => {
  if (reduced.matches) turn?.cancel();
});
display(Math.max(0, pageFor(location.hash)));
pager.hidden = false;
if (pageFor(location.hash) >= 0) restoreLocation();
