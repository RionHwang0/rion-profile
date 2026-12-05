import { createKineticType } from './kinetic-type.js';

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

function frame(word, tab, caption, label, text) {
  return { word, tab, caption, label, text };
}

const examples = {
  doc: [
    frame('ASK', '질문', '질문 읽기', '입력 질문', '사내 연수 신청은 몇 시에 마감되나요?'),
    frame(
      'FIND',
      '문서 검색',
      '공지에서 근거 찾기',
      '찾아낸 원문',
      '“연수 신청은 이번 주 금요일 17시에 마감합니다.”',
    ),
    frame(
      '5 PM',
      '답변',
      '원문에 맞춰 답하기',
      '예시 답변',
      '이번 주 금요일 오후 5시에 마감합니다.',
    ),
  ],
  data: [
    frame(
      'ASK',
      '질문',
      '질문 읽기',
      '입력 질문',
      '지난달 우리 지점 실적은 전달보다 얼마나 늘었나요?',
    ),
    frame(
      'SUM',
      '집계',
      '두 달의 실적 비교',
      '예시 집계',
      '전달 100건 → 지난달 112건. 증가분은 12건입니다.',
    ),
    frame('+12%', '답변', '변화율 계산하기', '예시 답변', '지난달 실적은 전달보다 12% 늘었습니다.'),
  ],
};
const demo = document.querySelector('.instrument');
const steps = [...demo.querySelectorAll('.playback button')];
const transport = demo.querySelector('.transport');
const label = demo.querySelector('.readout-label');
const output = demo.querySelector('.readout-text');
const fallback = demo.querySelector('.print-word');
const status = document.getElementById('announcement');
const cases = document.querySelector('.scenarios');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ink = 'ResizeObserver' in window ? createKineticType(demo.querySelector('canvas')) : null;
const dwell = 2050;
let mode = cases.querySelector(':checked').value;
let step = reduced.matches ? 2 : 0;
let playing = !reduced.matches;
let inView = !('IntersectionObserver' in window);
let remaining = dwell;
let timeout = 0,
  deadline = 0;

function updateClock() {
  if (timeout) {
    clearTimeout(timeout);
    remaining = Math.max(0, deadline - performance.now());
    timeout = 0;
  }
  const onScreen = inView && !document.hidden;
  ink?.setVisible(onScreen);
  if (!playing || !onScreen) return;
  deadline = performance.now() + remaining;
  timeout = window.setTimeout(() => {
    timeout = 0;
    selectStep(step + 1, true);
  }, remaining);
}

function drawStep(animate) {
  const current = examples[mode][step];
  demo.dataset.case = mode;
  steps.forEach((button, i) => {
    button.textContent = examples[mode][i].tab;
    button.setAttribute('aria-pressed', String(i === step));
  });
  demo.querySelector('.plate-caption').textContent = current.caption;
  demo.querySelector('.frame-count').textContent = '0' + (step + 1) + ' / 03';
  label.textContent = current.label;
  output.textContent = current.text;
  fallback.textContent = current.word;
  ink?.display(current.word, mode, animate && !reduced.matches);
  if (animate && !reduced.matches && output.animate) {
    output.animate(
      [
        { opacity: 0.15, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 280 },
    );
  }
}
function showTransport() {
  transport.dataset.icon = playing ? 'pause' : step === 2 ? 'replay' : 'play';
  transport.querySelector('span').textContent = playing
    ? '일시정지'
    : step === 2
      ? '다시 실행'
      : '재생';
}
function selectStep(next, auto) {
  clearTimeout(timeout);
  timeout = 0;
  remaining = dwell;
  step = next;
  playing = auto && next < 2 && !reduced.matches;
  ink?.setMotion(!reduced.matches);
  drawStep(true);
  showTransport();
  updateClock();
  status.textContent = label.textContent + '. ' + output.textContent;
}
// A known example can be run again without first choosing the other example.
cases.addEventListener('click', (event) => {
  if (event.target.matches('input') && event.target.value === mode) {
    selectStep(reduced.matches ? 2 : 0, true);
  }
});
cases.addEventListener('change', (event) => {
  mode = event.target.value;
  selectStep(reduced.matches ? 2 : 0, true);
});
steps.forEach((button, i) => button.addEventListener('click', () => selectStep(i, false)));
transport.addEventListener('click', () => {
  if (step === 2) {
    selectStep(0, true);
  } else {
    playing = !playing;
    ink?.setMotion(playing);
    showTransport();
    updateClock();
  }
});

reduced.addEventListener('change', () => {
  transport.hidden = reduced.matches;
  selectStep(reduced.matches ? 2 : 0, !reduced.matches);
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      updateClock();
    },
    { threshold: 0.12 },
  ).observe(demo);
}
document.addEventListener('visibilitychange', updateClock);
cases.hidden = false;
demo.querySelector('.playback').hidden = false;
transport.hidden = reduced.matches;
fallback.hidden = Boolean(ink);
ink?.setMotion(!reduced.matches);
drawStep(!reduced.matches);
showTransport();
updateClock();

const review = document.querySelector('.review');
const repair = review.querySelector('.repair');
function showCorrection(enabled) {
  review.classList.toggle('corrected', enabled);
  repair.textContent = enabled ? '오류 다시 보기' : '수정 결과 보기';
}
repair.addEventListener('click', () => showCorrection(!review.classList.contains('corrected')));
review.addEventListener('change', () => showCorrection(false));
repair.hidden = false;
