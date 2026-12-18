/* ============================================================
   홈 첫 화면 — 기기 목업 쇼케이스
   모니터 오른쪽 아래에 휴대폰을 겹쳐 한 쌍으로 배치한다.
   시안을 펼친 뒤 문의하거나 전체 레퍼런스 목록으로 이동할 수 있다.
   첫 방문(세션당 1회) 자동 표시, 홈 레퍼런스 구간 버튼으로 다시 열 수 있음.
   ============================================================ */
import { DESIGNS } from './showcase-data.js?v=4d3f9a5c';

const SEEN_KEY = 'noah_intro_seen';
const html = document.documentElement;
const root = document.getElementById('showcase-intro');
const N = DESIGNS.length;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

let sel = 0;
let mode = 'shelf';
let built = false;
let leaving = false;
let trigger = null;
let geo;
let items = [];   // [{ mon, phone }]

const $ = (s) => root.querySelector(s);
const track = (name, params) => { if (typeof gtag === 'function') gtag('event', name, params || {}); };
const circ = (i) => { let d = (i - sel) % N; if (d > N / 2) d -= N; if (d < -N / 2) d += N; return d; };

/* ── 기기 만들기 ── */
function build() {
  if (built) return;
  built = true;
  const mRow = $('[data-row="d"]');
  const pRow = $('[data-row="m"]');
  DESIGNS.forEach((d, i) => {
    const mon = document.createElement('button');
    mon.type = 'button';
    mon.className = 'sc-item sc-monitor';
    mon.dataset.i = i;
    mon.setAttribute('aria-label', `${d.nameKo} — ${d.industryKo}`);
    mon.innerHTML = '<span class="sc-screen"><span class="sc-view"><img class="sc-first" alt="" decoding="async"></span></span><span class="sc-stand" aria-hidden="true"></span>';
    const phone = document.createElement('button');
    phone.type = 'button';
    phone.className = 'sc-item sc-phone';
    phone.dataset.i = i;
    phone.tabIndex = -1;
    phone.setAttribute('aria-hidden', 'true');
    phone.innerHTML = '<span class="sc-screen"><span class="sc-view"><img class="sc-first" alt="" decoding="async"></span></span>';
    mRow.appendChild(mon);
    pRow.appendChild(phone);
    items.push({ mon, phone });
  });
  items.forEach(({ mon, phone }) => {
    for (const img of [mon.querySelector('img'), phone.querySelector('img')]) {
      img.addEventListener('load', () => img.classList.add('is-loaded'));
    }
  });
}

/* 세 쌍만 보인다. 회전할 때 새로 보이는 한 쌍만 추가한다. */
function loadNear() {
  items.forEach(({ mon, phone }, i) => {
    if (Math.abs(circ(i)) > 1) return;
    const d = DESIGNS[i];
    const a = mon.querySelector('img.sc-first');
    const b = phone.querySelector('img.sc-first');
    if (!a.src) a.src = d.d;
    if (!b.src) b.src = d.m;
  });
}

// 한 쌍의 바깥 크기를 기준으로 화면 너비와 남은 높이에 모두 맞춘다.
const stage = $('.sc-stage');
function measure() {
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const compact = W < 720 || W < root.clientHeight * 0.95;
  const detail = mode === 'detail';
  const phone = compact ? 0.32 : 0.26;
  const overlap = compact ? 0.115 : 0.065;
  const drop = compact ? 0.12 : 0.055;
  const fit = compact ? (detail ? 0.965 : 0.88) : (detail ? 0.81 : 0.71);
  const mw = Math.max(1, Math.floor(Math.min(1180, W * fit / (1 + phone - overlap),
    H * (detail ? 0.96 : 0.9) / (0.725 + drop))));
  const pw = Math.round(mw * phone);
  const width = mw + pw - mw * overlap;
  geo = { W, H, mw, pw, width, drop: mw * drop, compact };
  root.dataset.layout = compact ? 'compact' : 'wide';
  root.style.setProperty('--mw', mw + 'px');
  root.style.setProperty('--pw', pw + 'px');
}

function place() {
  const { W, H, mw, pw, width, drop, compact } = geo;
  const detail = mode === 'detail';
  const height = mw * 0.725 + drop;
  const gap = compact ? 12 : 32;
  items.forEach(({ mon, phone }, i) => {
    const off = circ(i);
    const a = Math.abs(off);
    const side = Math.sign(off);
    const visible = a === 0 || (a === 1 && !detail && !compact);
    const scale = a === 0 ? 1 : 0.72;
    const distance = Math.max(W * 0.52, width * (1 + scale) / 2 + gap);
    const x = side * (distance + (a > 1 ? W * 0.45 : 0));
    const bottom = (height * scale - H) / 2;
    for (const el of [mon, phone]) {
      const isPhone = el === phone;
      const dx = x + (isPhone ? width - pw : mw - width) * scale / 2;
      const dy = bottom - (isPhone ? 0 : drop * scale);
      el.style.transform = 'translateX(-50%) translate(' + dx + 'px,' + dy + 'px) rotateY(' + (-side * 14) + 'deg) scale(' + scale + ')';
      el.style.opacity = visible ? (a === 0 ? 1 : 0.55) : 0;
      el.style.zIndex = String(20 - a);
      el.dataset.off = String(off);
      el.classList.toggle('is-far', !visible);
    }
    mon.tabIndex = a === 0 && !detail ? 0 : -1;
  });
}

/* ── 선택·캡션 ── */
function select(i, announce = true) {
  sel = ((i % N) + N) % N;
  const d = DESIGNS[sel];
  root.style.setProperty('--accent', d.accent);
  $('[data-sc-name]').textContent = d.nameKo;
  $('[data-sc-meta]').textContent = `${d.industryKo} · ${d.tagKo}`;
  $('[data-sc-count]').textContent = `${sel + 1} / ${N}`;
  $('[data-sc-d-eyebrow]').textContent = `REFERENCE · ${String(sel + 1).padStart(2, '0')} · ${d.industryKo}`;
  $('[data-sc-d-name]').textContent = d.nameKo;
  $('[data-sc-d-tag]').textContent = d.tagKo;
  $('[data-sc="visit"]').href = d.url;
  $('[data-sc="how"]').href = '/contact?design=' + encodeURIComponent(d.slug) + '#consult-form';
  measure();
  loadNear();
  place();
  scheduleScroll();
  if (announce) $('.sc-live').textContent = `${sel + 1}번째, ${d.nameKo}. ${d.industryKo}.`;
}

/* ── 두 화면을 긴 캡처로 바꿔 천천히 스크롤 ── */
function startScroll(view, src, ratio, delay) {
  if (view.classList.contains('is-scrolling')) return;   // 고르다 펼치면 하던 스크롤을 이어감
  let tall = view.querySelector('img.sc-tall');
  if (!tall) {
    tall = document.createElement('img');
    tall.className = 'sc-tall';
    tall.alt = '';
    tall.decoding = 'async';
    tall.addEventListener('load', () => tall.classList.add('is-loaded'));
    view.appendChild(tall);
  }
  const w = view.clientWidth;
  const h = view.clientHeight;
  const shift = Math.min(0, h - w * ratio);
  view.style.setProperty('--shift', `${Math.round(shift)}px`);
  view.style.setProperty('--dur', `${Math.max(8, Math.min(20, Math.abs(shift) / 45)).toFixed(1)}s`);
  view.style.setProperty('--delay', `${delay}s`);
  if (!tall.src) tall.src = src;
  // 다 받아진 뒤 바꿔 끼움 (빈 화면 깜빡임 없게). 그새 다른 디자인으로 넘어갔으면 켜지 않음
  const go = () => { if (!leaving && view.closest('.sc-item').dataset.off === '0') view.classList.add('is-scrolling'); };
  if (tall.complete && tall.naturalWidth) go(); else tall.addEventListener('load', go, { once: true });
}
function stopScroll() {
  root.querySelectorAll('.sc-view.is-scrolling').forEach((v) => v.classList.remove('is-scrolling'));
}

/* 고르는 중 1초 머물면, 펼친 뒤엔 기기가 자리 잡으면(0.65초) 가운데 모니터·휴대폰이 스크롤 */
let scrollTimer = 0;
document.addEventListener('visibilitychange', () => {
  if (html.classList.contains('intro-on')) scheduleScroll();
});
function scheduleScroll() {
  clearTimeout(scrollTimer);
  if (mode === 'shelf') stopScroll();
  if (reduceMotion.matches || splashOn() || leaving || document.hidden || navigator.connection?.saveData) return;
  const detail = mode === 'detail';
  scrollTimer = setTimeout(() => {
    const d = DESIGNS[sel];
    const { mon, phone } = items[sel];
    startScroll(mon.querySelector('.sc-view'), d.dt, d.dtRatio, detail ? 1.4 : 0);
    startScroll(phone.querySelector('.sc-view'), d.mt, d.mtRatio, detail ? 1.4 : 0);
  }, detail ? 650 : 1000);
}

function setMode(next) {
  mode = next;
  root.dataset.mode = next;
  $('[data-sc-bar="shelf"]').hidden = next === 'detail';
  $('[data-sc-bar="detail"]').hidden = next !== 'detail';
  measure();
  place();
  scheduleScroll();
  const d = DESIGNS[sel];
  if (next === 'detail') {
    $('.sc-live').textContent = `${d.nameKo}을 펼쳤습니다. 이 시안으로 문의하거나 다른 레퍼런스를 볼 수 있습니다.`;
    track('intro_open', { item: d.slug });
    $('[data-sc="how"]').focus({ preventScroll: true });
  } else {
    $('.sc-stage').focus({ preventScroll: true });
  }
}

/* ── 쇼케이스 앞 브랜드 인트로 (index.html .sc-splash) ──
   애니메이션은 첫 화면부터 CSS로 재생되고, 여기서는 끝나는 시점만 잡아 위로 걷어냄.
   화면을 누르거나 아무 키나 누르면 바로 쇼케이스로. 홈 중간의 '펼쳐 보기'로 다시 열 때는 건너뜀 */
const splash = root?.querySelector('[data-sc-splash]');
const splashOn = () => !!splash && html.classList.contains('intro-on') && !html.classList.contains('splash-off');
let splashTimer = 0;
function endSplash(method) {
  if (!splashOn() || splash.classList.contains('is-out')) return;
  clearTimeout(splashTimer);
  if (method) track('intro_splash_skip', { method });
  splash.classList.add('is-out');
  setTimeout(() => {
    html.classList.add('splash-off');
    splash.classList.remove('is-out');
    scheduleScroll();
    $('.sc-stage').focus({ preventScroll: true });
  }, reduceMotion.matches ? 200 : 900);
}
splash?.addEventListener('click', (e) => { e.stopPropagation(); endSplash('click'); });
root?.addEventListener('keydown', (e) => {
  if (!splashOn() || e.key === 'Tab') return;
  e.preventDefault();
  e.stopImmediatePropagation();
  endSplash('key');
}, true);
if (splashOn()) {
  // 글꼴이 준비돼 재생이 시작된 시점(index.html 게이트의 __splashT0)부터 약 5.2초(움직임 줄이기면 2.4초) 뒤에 걷음
  const arm = () => {
    const played = performance.now() - (window.__splashT0 ?? performance.now());
    splashTimer = setTimeout(endSplash, Math.max(300, (reduceMotion.matches ? 2400 : 5200) - played));
  };
  if (window.__splashT0 != null) arm(); else window.addEventListener('splash:start', arm, { once: true });
}

/* ── 열기 / 나가기 ── */
function start(from = document.activeElement) {
  leaving = false;
  root.classList.remove('is-leaving');
  trigger = from;
  html.classList.add('intro-on');
  build();
  mode = 'shelf';
  root.dataset.mode = 'shelf';
  $('[data-sc-bar="shelf"]').hidden = false;
  $('[data-sc-bar="detail"]').hidden = true;
  select(sel, false);
  // 처음 열자마자 새로고침해도 같은 탭에서 인트로를 반복하지 않는다.
  try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (_) {}
  track('intro_view');
  requestAnimationFrame(() => (splashOn() ? splash : $('.sc-stage')).focus({ preventScroll: true }));
}

/* 문의 시 선택한 시안을 상담 신청서에 전달한다. */
const PICK_KEY = 'noah_pick';
function rememberPick(d) {
  try { localStorage.setItem(PICK_KEY, JSON.stringify({ slug: d.slug, nameKo: d.nameKo, ts: Date.now() })); } catch (_) { return false; }
  track('select_item', { item_list_name: 'showcase', items: [{ item_id: d.slug, item_name: d.nameKo }] });
  return true;
}

function exit(method) {
  if (leaving) return;
  leaving = true;
  clearTimeout(scrollTimer);
  const d = DESIGNS[sel];
  track('intro_exit', { method, item: d?.slug });
  const finish = () => {
    stopScroll();
    html.classList.remove('intro-on', 'intro-leaving');
    root.classList.remove('is-leaving');
    if (trigger?.matches('[data-showcase-open]') && trigger.isConnected) {
      trigger.focus({ preventScroll:true });
      return;
    }
    const h1 = document.querySelector('#hero h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  };
  html.classList.add('intro-leaving');
  root.classList.add('is-leaving');
  setTimeout(finish, reduceMotion.matches ? 220 : 980);
}

/* ── 입력 ── */
let swipe = null;
let swallowClick = false;
root?.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.sc-stage')) return;
  swipe = { x: e.clientX, y: e.clientY };
});
root?.addEventListener('pointerup', (e) => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;
  swipe = null;
  if (mode === 'shelf' && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
    swallowClick = true;
    select(sel + (dx < 0 ? 1 : -1));
    setTimeout(() => { swallowClick = false; }, 0);
  }
});

root?.addEventListener('click', (e) => {
  if (swallowClick) return;
  const act = e.target.closest('[data-sc]')?.dataset.sc;
  if (act === 'prev') return select(sel - 1);
  if (act === 'next') return select(sel + 1);
  if (act === 'open') return setMode('detail');
  if (act === 'back') return setMode('shelf');
  if (act === 'how') rememberPick(DESIGNS[sel]);
  if (act === 'how' || act === 'more') track('intro_exit', { method: act, item: DESIGNS[sel].slug });
  if (act === 'skip') return exit('skip');
  if (act === 'visit') return track('intro_visit', { item: DESIGNS[sel].slug });
  const item = e.target.closest('.sc-item');
  if (!item || mode !== 'shelf') return;
  const i = Number(item.dataset.i);
  if (i === sel) setMode('detail');
  else select(i);
});

root?.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea')) return;
  if (e.key === 'Tab') {
    const stops = [...root.querySelectorAll('a[href], button, [tabindex]')].filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length);
    if (stops.length && (e.shiftKey ? stops[0] : stops.at(-1)) === document.activeElement) {
      e.preventDefault();
      (e.shiftKey ? stops.at(-1) : stops[0]).focus();
    }
    return;
  }
  if (e.key === 'Escape') { e.preventDefault(); return mode === 'detail' ? setMode('shelf') : exit('skip'); }
  if (mode !== 'shelf') return;
  if (e.key === 'ArrowRight') { e.preventDefault(); select(sel + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); select(sel - 1); }
  else if (e.key === 'Enter' && e.target.closest('.sc-stage')) { e.preventDefault(); setMode('detail'); }
});

let resizeRaf = 0;
function resizeShowcase() {
  if (!html.classList.contains('intro-on')) return;
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    measure();
    place();
    stopScroll();
    scheduleScroll();
  });
}
window.addEventListener('resize', resizeShowcase);
if ('ResizeObserver' in window) new ResizeObserver(resizeShowcase).observe(stage);

/* 홈 레퍼런스 구간의 "펼쳐 보기" */
document.querySelectorAll('[data-showcase-open]').forEach((el) => {
  el.addEventListener('click', () => { html.classList.add('splash-off'); start(el); });
});

if (root && html.classList.contains('intro-on')) start();
// 초기화 도중 오류가 나도 첫 화면이 가려지지 않게, 시작이 끝난 뒤에만 준비 완료를 알린다.
if (root) window.__scReady = true;
