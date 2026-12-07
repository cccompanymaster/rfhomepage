// NOAH 관리자 화면(/admin) — 비밀번호를 확인한 요청에만 칼럼 대기열·원고를 보여 줍니다.
//
// - 사이트의 나머지 페이지는 예전처럼 정적 파일(assets)이 그대로 내보냅니다.
//   wrangler.toml 의 run_worker_first 가 /admin 경로만 이 워커로 보냅니다.
// - 관리자 화면과 데이터는 정적 파일이 아니라 이 워커 안에 묶여 있어서,
//   주소를 바꿔 부르는 식으로 정적 파일 쪽에서 우회해 볼 수 없습니다.
// - 비밀번호는 저장소에 두지 않습니다. Cloudflare 대시보드에서 비밀 값 ADMIN_PASSWORD 로 넣습니다.
//   (설정 방법: ADMIN_SETUP.md) 값이 없으면 관리자 화면은 열리지 않습니다(503).
import PAGE from './admin.html';
import DATA from './admin-data.json';

const NO_INDEX = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
};
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
  + "font-src 'self' data:; img-src 'self' data: https:; connect-src 'self'; "
  + "base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const enc = new TextEncoder();

async function same(a, b) {
  // 길이·내용과 상관없이 같은 시간이 걸리도록 해시끼리 비교
  const [x, y] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  return crypto.subtle.timingSafeEqual(x, y);
}

async function authorized(request, env) {
  const h = request.headers.get('Authorization') || '';
  if (!h.startsWith('Basic ')) return false;
  let decoded;
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(h.slice(6)), (c) => c.charCodeAt(0)));
  } catch {
    return false;
  }
  const i = decoded.indexOf(':');
  if (i < 0) return false;
  const user = decoded.slice(0, i);
  const pass = decoded.slice(i + 1);
  const okUser = await same(user, env.ADMIN_USER || 'admin');
  const okPass = await same(pass, env.ADMIN_PASSWORD);
  return okUser && okPass;
}

function respond(body, status, type, extra = {}) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': type, ...NO_INDEX, ...extra },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const isAdmin = path === '/admin' || path.startsWith('/admin/');
    if (!isAdmin) return env.ASSETS.fetch(request);

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return respond('허용되지 않는 요청입니다.', 405, 'text/plain; charset=utf-8', { Allow: 'GET, HEAD' });
    }
    if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12) {
      return respond('관리자 비밀번호가 아직 설정되지 않았습니다. ADMIN_SETUP.md를 보고 Cloudflare에서 ADMIN_PASSWORD(12자 이상)를 넣어 주세요.',
        503, 'text/plain; charset=utf-8');
    }
    if (!(await authorized(request, env))) {
      return respond('로그인이 필요합니다.', 401, 'text/plain; charset=utf-8', {
        'WWW-Authenticate': 'Basic realm="NOAH admin", charset="UTF-8"',
      });
    }

    if (path === '/admin') return Response.redirect(url.origin + '/admin/', 301);
    if (path === '/admin/') return respond(PAGE, 200, 'text/html; charset=utf-8', { 'Content-Security-Policy': CSP });
    if (path === '/admin/data.json') {
      return respond(JSON.stringify(DATA), 200, 'application/json; charset=utf-8');
    }
    return respond('없는 주소입니다.', 404, 'text/plain; charset=utf-8');
  },
};
