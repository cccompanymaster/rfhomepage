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

## 대표님이 하실 일 (Cloudflare 대시보드)

1. **관리자 비밀번호** — Workers & Pages → rfhomepage → Settings → Variables and Secrets → Secret `ADMIN_PASSWORD`(12자 이상). `ADMIN_SETUP.md` 참고
2. **DNSSEC 켜기** — noahhomepage.co.kr → DNS → Settings → DNSSEC → Enable → 화면에 나온 DS 값을 도메인 등록 업체(가비아 등) 관리 화면의 DNSSEC 칸에 등록
3. **메일 위조 방지** (이 도메인으로 메일을 보내지 않는 동안) — DNS → Records에 TXT 2개 추가
   - 이름 `@`, 내용 `v=spf1 -all`
   - 이름 `_dmarc`, 내용 `v=DMARC1; p=reject;`
   - 나중에 도메인 이메일을 만들면 그 서비스 안내대로 바꿉니다
4. **관리자 로그인 시도 제한** — Security → WAF → Rate limiting rules → 경로 `/admin/login`, 같은 IP에서 1분에 5회 넘으면 차단 (무료 요금제에 규칙 1개 포함)
5. **확인만 할 것** — Security → WAF의 무료 관리형 규칙 켜짐, SSL/TLS → Edge Certificates의 Always Use HTTPS·Minimum TLS 1.2(현재 동작은 정상), 계정 **2단계 인증**, 쓰지 않는 API 토큰 삭제
6. (예전 안내 그대로) 강화한 구글 앱스 스크립트(상담·주문 폼) 붙여넣고 다시 배포 — `APPSSCRIPT_SETUP.md`

## 이번 점검에서 바꾼 것

- `worker/index.js` — 관리자 화면 응답에 HSTS·Permissions-Policy·COOP 추가
- `.github/workflows/security-check.yml` — 이 점검을 매주 자동 실행
