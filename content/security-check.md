# 사이트 보안 점검 (2026-12-08)

실제 사이트(noahhomepage.co.kr)를 GitHub Actions에서 밖에서 두드려 본 결과입니다.
매주 월요일 자동으로 다시 돕니다 — Actions 탭 **"사이트 보안 점검"**, **"관리자 잠금 점검"**.

## 결과 요약

| 항목 | 결과 | 상태 |
|---|---|---|
| HTTP → HTTPS 강제 | `http://`, `http://www`, `https://www` 모두 `https://noahhomepage.co.kr/`로 301 | 양호 |
| TLS 버전 | 1.0·1.1 거절, 1.2·1.3 허용 | 양호 |
| 인증서 | Google Trust Services 발급, `noahhomepage.co.kr`·`*.noahhomepage.co.kr`, 2027-02-07까지 (Cloudflare 자동 갱신) | 양호 |
| 보안 헤더 (홈·가격·칼럼·결제·사전정보) | HSTS(preload)·CSP·X-Frame-Options·nosniff·Referrer-Policy·Permissions-Policy·COOP 모두 있음, 서버 정보 노출 없음 | 양호 |
| 노출되면 안 되는 파일 28곳 | `.git`·`.env`·`wrangler.toml`·`_headers`·원고(`content/`)·도구·워커 파일·설정 문서 등 모두 404 | 양호 |
| 혼합 콘텐츠(http 리소스) | 홈·가격·결제 0개 | 양호 |
| 저장소 비밀값 | API 키·비밀 키 패턴 없음 | 양호 |
| security.txt | 있음 (신고 메일, 2027-11-08 만료) | 양호 |
| 관리자 화면 `/admin` | 로그인 없이 화면·데이터 안 나옴. 다만 **비밀번호 미설정으로 잠긴 상태** | 조치 필요(대표님) |
| 관리자 응답 헤더 | HSTS·Permissions-Policy 빠져 있었음 → 12/08 추가 | 고침 |
| DNSSEC | DS 레코드 없음 (꺼져 있음) | 권장 |
| 메일 위조 방지 (SPF·DMARC) | 없음 — 누구나 `@noahhomepage.co.kr`을 사칭한 메일을 보낼 수 있음 | 권장 |
| CAA | 없음 (어느 인증기관이든 이 도메인 인증서 발급 가능) | 선택 |
| CSP `script-src 'unsafe-inline'` | 인라인 스크립트 허용 — 사용자 글이 올라오지 않는 정적 사이트라 위험은 낮음 | 나중에 개선 |

## 대표님이 하실 일

단계별 작업 지침은 **`SECURITY_TODO.md`**(저장소 맨 위)에 있습니다: 계정 2단계 인증 → 관리자 비밀번호 → 폼 스크립트 강화판 → SPF·DMARC → DNSSEC → 로그인 시도 제한 → GitHub 비밀값 차단 → 확인만 할 것.

## 이번 점검에서 바꾼 것

- `worker/index.js` — 관리자 화면 응답에 HSTS·Permissions-Policy·COOP 추가
- `.github/workflows/security-check.yml` — 이 점검을 매주 자동 실행
