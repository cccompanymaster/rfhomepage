// NOAH 관리자 화면(/admin) — 로그인한 사람에게 유입 통계와 칼럼 대기열·원고를 보여 줍니다.
//
// - 사이트의 나머지 페이지는 예전처럼 정적 파일(assets)이 그대로 내보냅니다.
//   wrangler.toml 의 run_worker_first 가 관리자 경로와 통계 수집 요청을 이 워커로 보냅니다.
// - 관리자 화면과 데이터는 정적 파일이 아니라 이 워커 안에 묶여 있어서,
//   주소를 바꿔 부르는 식으로 정적 파일 쪽에서 우회해 볼 수 없습니다.
// - 비밀번호는 저장소에 두지 않습니다. Cloudflare 대시보드에서 비밀 값 ADMIN_PASSWORD 로 넣습니다.
//   (설정 방법: ADMIN_SETUP.md) 값이 없으면 관리자 화면은 열리지 않습니다(503).
// - 로그인은 서명한 쿠키로 유지합니다: 최대 8시간, 브라우저를 닫으면 끝, 로그아웃 버튼으로 바로 끝.
//   비밀번호를 바꾸면 서명 키가 바뀌어 이미 로그인된 곳도 모두 풀립니다.
//   (예전 방식인 브라우저 기본 로그인 창은 브라우저가 비밀번호를 기억해 다시 묻지 않았기 때문에 걷어 냈습니다.)
import PAGE from './admin.html';
import LOGIN from './login.html';
import DATA from './admin-data.json';
import { recordMetric, readMetrics } from './metrics.js';
export { SiteMetrics } from './metrics.js';

const COOKIE = '__Host-noah_admin';
const SESSION_SECONDS = 8 * 60 * 60;

const NO_INDEX = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  // 사이트 다른 페이지(_headers)와 같은 기본 보안 헤더
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  // same-origin: 같은 사이트 안 요청에만 출처를 보냄 (no-referrer면 로그인 폼의 Origin이 null이 되어 막힘)
  'Referrer-Policy': 'same-origin',
};
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
  + "font-src 'self' data:; img-src 'self' data: https:; connect-src 'self'; "
  + "base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const HTML = 'text/html; charset=utf-8';
const TEXT = 'text/plain; charset=utf-8';

const enc = new TextEncoder();

function respond(body, status, type, extra = {}) {
  return new Response(body, { status, headers: { 'Content-Type': type, ...NO_INDEX, ...extra } });
}
function page(body, status, extra = {}) {
  return respond(body, status, HTML, { 'Content-Security-Policy': CSP, ...extra });
}
function loginPage(message, status = 401) {
  const m = message ? `<p class="err" role="alert">${message}</p>` : '';
  return page(LOGIN.replace('{{MESSAGE}}', m), status);
}
function locked(why) {
  const box = `<div class="locked" role="alert"><strong>이 화면은 잠겨 있습니다.</strong><br>${why}<br>`
    + 'Cloudflare → Workers &amp; Pages → rfhomepage → Settings → Variables and Secrets에서 '
    + '<b>Type: Secret</b>, 이름 <code>ADMIN_PASSWORD</code>, 12자 이상 값을 넣고 배포하면 로그인할 수 있습니다. (안내: 저장소의 ADMIN_SETUP.md)</div>';
  return page(LOGIN.replace('{{MESSAGE}}', '').replace(/<form[\s\S]*?<\/form>/, box), 503);
}
function redirect(to, extra = {}) {
  return new Response(null, { status: 303, headers: { Location: to, ...NO_INDEX, ...extra } });
}

async function same(a, b) {
  // 길이·내용과 상관없이 같은 시간이 걸리도록 해시끼리 비교
  const [x, y] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(a))),
    crypto.subtle.digest('SHA-256', enc.encode(String(b))),
  ]);
  return crypto.subtle.timingSafeEqual(x, y);
}

async function hmacKey(env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode('noah-admin-session:' + env.ADMIN_PASSWORD));
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s) {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(t + '='.repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0));
}

async function makeToken(env) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const nonce = b64url(crypto.getRandomValues(new Uint8Array(12)));
  const payload = `${exp}.${nonce}`;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(payload));
  return `${payload}.${b64url(sig)}`;
}

async function validSession(request, env) {
  const cookie = request.headers.get('Cookie') || '';
  const m = cookie.match(new RegExp('(?:^|;\\s*)' + COOKIE.replace(/[-]/g, '\\-') + '=([A-Za-z0-9_.-]+)'));
  if (!m) return false;
  const parts = m[1].split('.');
  if (parts.length !== 3) return false;
  const [exp, nonce, sig] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now() / 1000) return false;
  try {
    return await crypto.subtle.verify('HMAC', await hmacKey(env), unb64url(sig), enc.encode(`${exp}.${nonce}`));
  } catch {
    return false;
  }
}

function sameOrigin(request, url) {
  // 다른 사이트에서 몰래 보낸 로그인·로그아웃 요청 막기
  const origin = request.headers.get('Origin');
  if (origin) return origin === url.origin;
  const ref = request.headers.get('Referer');
  return !!ref && ref.startsWith(url.origin + '/');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/api/metrics') return recordMetric(request, env);
    const isAdmin = path === '/admin' || path.startsWith('/admin/');
    if (!isAdmin) return env.ASSETS.fetch(request);

    if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12) {
      // 비밀번호가 없으면 아무도 들어올 수 없게 잠근 채, 잠겨 있다는 화면만 보여 줌
      const why = env.ADMIN_PASSWORD
        ? 'Cloudflare에 넣은 관리자 비밀번호가 12자보다 짧아 쓸 수 없습니다.'
        : '관리자 비밀번호가 아직 Cloudflare에 설정되지 않았습니다.';
      if (path === '/admin/data.json' || path === '/admin/metrics.json') return respond('{"error":"locked"}', 503, 'application/json; charset=utf-8');
      return locked(why);
    }

    // 로그인
    if (path === '/admin/login') {
      if (request.method !== 'POST') return redirect('/admin/');
      if (!sameOrigin(request, url)) return respond('허용되지 않는 요청입니다.', 403, TEXT);
      let pw = '';
      try {
        pw = String((await request.formData()).get('password') || '');
      } catch {
        pw = '';
      }
      if (!(await same(pw, env.ADMIN_PASSWORD))) {
        await new Promise((r) => setTimeout(r, 800));       // 비밀번호 맞히기 시도를 느리게
        return loginPage('비밀번호가 맞지 않습니다.');
      }
      const token = await makeToken(env);
      return redirect('/admin/', {
        'Set-Cookie': `${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict`,
      });
    }

    // 로그아웃
    if (path === '/admin/logout') {
      if (request.method !== 'POST' || !sameOrigin(request, url)) return redirect('/admin/');
      return redirect('/admin/', { 'Set-Cookie': `${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0` });
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return respond('허용되지 않는 요청입니다.', 405, TEXT, { Allow: 'GET, HEAD' });
    }
    if (path === '/admin') return redirect('/admin/');

    const ok = await validSession(request, env);
    if (path === '/admin/google') {
      if (!ok) return redirect('/admin/');
      if (request.method !== 'GET') return respond('허용되지 않는 요청입니다.', 405, TEXT);
      return env.SEARCH.fetch('https://search.internal/' + url.search);
    }
    if (path === '/admin/data.json' || path === '/admin/metrics.json') {
      if (!ok) return respond('{"error":"login"}', 401, 'application/json; charset=utf-8');
      if (path === '/admin/metrics.json') {
        const report = await readMetrics(url, env);
        return respond(JSON.stringify(report || {error: 'date_range'}), report ? 200 : 400, 'application/json; charset=utf-8');
      }
      return respond(JSON.stringify(DATA), 200, 'application/json; charset=utf-8');
    }
    if (path === '/admin/') return ok ? page(PAGE, 200) : loginPage('');
    return ok ? respond('없는 주소입니다.', 404, TEXT) : redirect('/admin/');
  },
};
