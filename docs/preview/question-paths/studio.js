const menu = document.querySelector('.mobile-menu');
const menuButton = menu.querySelector('summary');

document.addEventListener('click', (event) => {
  if (menu.open && (!menu.contains(event.target) || event.target.closest('nav a'))) {
    menu.open = false;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menuButton.focus();
  }
});

if (
  'IntersectionObserver' in window &&
  window.matchMedia('(prefers-reduced-motion: no-preference)').matches
) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.15 },
  );

  for (const element of document.querySelectorAll('.work-copy, .story-body, .notes-head')) {
    observer.observe(element);
  }
}
