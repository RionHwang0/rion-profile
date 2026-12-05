import { setupThreads } from './threads.js';

const choosePath = setupThreads(document.getElementById('threads'), document.getElementById('motion'));
const questions = document.getElementById('questions');

function updateQuestion() {
  const path = questions.querySelector('input:checked').value;
  document.body.dataset.path = path;
  document.getElementById('evidence').textContent =
    path === 'doc' ? '해당 규정의 원문 조항' : '지점·기간별 실적 집계';
  choosePath(path);
}
questions.addEventListener('change', updateQuestion);
window.addEventListener('pageshow', updateQuestion);
updateQuestion();

const steps = Array.from(document.querySelectorAll('.case-step'));
const entered = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('entered');
        entered.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.22 },
);
steps.forEach((step) => entered.observe(step));
let scheduled = false;
function setReadingStep() {
  scheduled = false;
  const line = innerHeight * 0.55;
  const list = document.querySelector('.case-list');
  const first = steps[0].querySelector('.step-mark').getBoundingClientRect().top + 11;
  const last = steps[steps.length - 1].querySelector('.step-mark').getBoundingClientRect().top + 11;
  const progress = Math.max(0, Math.min(1, (line - first) / (last - first)));
  list.style.setProperty('--trace-top', first - list.getBoundingClientRect().top + 'px');
  list.style.setProperty('--trace-size', (last - first) * progress + 'px');
  let index = 0;
  steps.forEach((step, i) => {
    if (step.getBoundingClientRect().top < line) index = i;
  });
  steps.forEach((step, i) => step.classList.toggle('current', i === index));
}
function scheduleReadingStep() {
  if (!scheduled) {
    scheduled = true;
    requestAnimationFrame(setReadingStep);
  }
}
window.addEventListener('scroll', scheduleReadingStep, { passive: true });
window.addEventListener('resize', scheduleReadingStep);
setReadingStep();

const mobileMenu = document.querySelector('.mobile-menu');
const menuToggle = mobileMenu.querySelector('summary');
mobileMenu.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (link) {
    mobileMenu.open = false;
    const heading = document.querySelector(link.hash + ' h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mobileMenu.open) {
    mobileMenu.open = false;
    menuToggle.focus();
  }
});
document.addEventListener('pointerdown', (event) => {
  if (mobileMenu.open && !mobileMenu.contains(event.target)) mobileMenu.open = false;
});
