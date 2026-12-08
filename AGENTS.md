# NOAH 노아홈페이지 — 작업 지침

이 저장소에서 일하는 모든 작업자(Claude·Codex·사람)가 지키는 규칙입니다. 대표님이 그동안 정한 내용을 한곳에 모았습니다.
자세한 절차는 맨 아래 **문서 지도**의 각 문서에 있고, 이 문서와 다르면 **이 문서와 대표님의 최신 지시가 우선**합니다.

## 0. 꼭 지킬 다섯 가지

1. **브랜치는 `claude/homepage-reference-designs-SXEMC` 하나.** 여기에만 커밋·푸시하고, PR은 대표님이 요청할 때만 만듭니다. 푸시하면 바로 실제 사이트에 배포됩니다.
2. **저장소는 공개입니다.** 비밀번호·API 키·결제 비밀 키는 절대 커밋하지 않습니다(→ Cloudflare Secret). 계좌번호·생년월일은 어디에도 올리지 않습니다.
3. **약속할 수 없는 것을 약속하지 않습니다.** 검색 순위·상위노출·AI 인용·매출 효과를 "보장"하지 않고, 가짜 통계·후기·고객 사례·결제 성공 화면을 만들지 않습니다.
4. **가격은 사이트(`pricing.html`)와 똑같이.** 기본 패키지 149,000원(부가세 별도). 바꿀 때는 4-2의 파일을 한 번에 고칩니다.
5. **보고는 한국어로, 쉬운 말로.** 확인한 것과 확인하지 못한 것을 나눠 말하고, 대표님이 하실 일은 화면 이름까지 적습니다.

## 1. 저장소와 배포

- 정적 HTML 사이트. **Cloudflare Workers Static Assets**로 배포(`wrangler.toml`), 빌드 명령 없이 파일 그대로 올라갑니다.
- `/admin` 경로만 작은 워커(`worker/index.js`)가 받습니다(`run_worker_first`). 나머지는 정적 파일 + `_headers`(보안·캐시 헤더) + `_redirects`.
- 사이트에 올리지 않는 폴더는 `.assetsignore`에 있습니다: `content/`(원고·운영 문서), `tools/`, `scripts/`, `worker/`, `*.md` 등. **새 내부 폴더를 만들면 `.assetsignore`에 먼저 추가**합니다.
- 푸시 후 GitHub Actions: IndexNow(바뀐 페이지를 검색엔진에 알림), 관리자 잠금 점검, 사이트 보안 점검, SEO 측정.

## 2. Git 규칙

- 작업 전 `git pull --ff-only origin claude/homepage-reference-designs-SXEMC`. 다른 작업자가 같은 브랜치에 올립니다.
- **이번 작업으로 바뀐 파일만** 골라 커밋합니다. 남의 미커밋 변경을 섞지 않습니다.
- 커밋 메시지는 한국어로 "무엇을 왜" 바꿨는지. 커밋·파일에 AI 모델 이름을 적지 않습니다.
- 푸시가 네트워크 오류면 2·4·8·16초 간격으로 최대 4번 다시 시도. 원격에 새 커밋이 있어 거절되면 force-push하지 말고 받아서 합칩니다.
- 푸시 뒤에는 커밋의 **Workers Builds** 체크가 `success`인지 확인합니다(`gh api repos/cccompanymaster/rfhomepage/commits/<sha>/check-runs`).

## 3. 비밀·개인정보·보안

- 비밀값은 Cloudflare 대시보드의 **Secret**에만: 관리자 비밀번호 `ADMIN_PASSWORD`, 결제(NicePay·포트원) 비밀 키 등. 채팅에 붙여 넣게 하지도 않습니다.
- 대표 이메일(cccompanymaster@gmail.com)은 사이트의 공개 연락처로만 씁니다. 외부 서비스 요청에 개인정보를 넣지 않습니다.
- 보안 헤더(CSP 등)는 `_headers`. 광고·분석 도구를 더할 때는 `assets/js/tags.js`의 `TAG_IDS`에 ID를 넣고 `python3 tools/sync_tags.py` — CSP·개인정보처리방침·캐시 버전이 같이 바뀝니다.
- 결제는 PG 승인 결과로만 성공을 표시합니다. 테스트라도 "결제 완료"를 꾸며 보이지 않습니다.
- 데모·레퍼런스(`templates/`)에는 실제 회사명·실존 인물을 쓰지 않습니다.
- 폰트는 **상업적 무료 사용이 허용된 것만**(라이선스 파일 함께 보관).
- 점검 결과와 남은 조치: `content/security-check.md`.

## 4. 상품·가격 (사이트 기준, 2026-11-21 개편)

| 항목 | 가격 | 내용 |
|---|---|---|
| 기본 패키지 | **149,000원** | 제작 + 1년 호스팅 + 1년 무제한 텍스트 수정. 부가세 별도(합계 163,900원), 도메인 별도(연 15,000원~) |
| 서브페이지 추가 | 50,000원~ / 페이지 | 분량에 따라 견적 |
| 로고 제작(심플) | 무료 | 원하는 분만 |
| 문의 폼 + 자동 메일 | 50,000원 | 구글 시트 기록 |
| 네이버·구글·빙 검색 등록 | 무료 | 원하는 분만, IndexNow 포함 |
| SEO 심화 세팅 | 50,000원 | 키워드·메타·구조화 데이터 |
| AI 상위노출 · 구글 상위노출 | **가격 문의** | 인용·순위는 약속하지 않음 |
| 당일 제작 | +50,000원 | 자료가 모두 준비된 경우 |
| 유지보수 1년 | **200,000원 / 년** | 이미 만든 페이지의 **이미지·텍스트 수정 + 팝업 배너**. 새 페이지·디자인 변경·새 기능은 제외 |

- **명함 옵션은 없습니다**(11/21 삭제). 옵션 안내 주소는 **`/pricing#options`**(`/options`는 이리로 넘어감).
- 모든 가격은 부가세 별도로 표기합니다.

### 4-2. 가격·옵션을 바꿀 때 함께 고칠 곳

`pricing.html` · `checkout.html`(기본가·부가세·합계) · `index.html` · `about.html` · `contact.html` · `process.html` · `intake.html` · `references.html` · `terms.html`(개정일) · `llms.txt` · `content/charts.json`(가격 비교 차트 → `python3 tools/build_charts.py`) · `content/brochure/brochure.html`(→ 소개서 PDF 다시 만들기) · `content/COLUMN_DAILY.md` · `tools/check_columns.py`(기본가 점검 숫자) · `content/cowork-nicepay-prompt.md` · `content/pricing-review.md`(변경 이력)
→ 바꾼 뒤 `git grep`으로 옛 금액이 남았는지 확인하고, 외부 등록처(크몽·스마트플레이스·구글 비즈니스)는 대표님께 고칠 목록으로 알립니다.

## 5. 콘텐츠 원칙 (사이트·칼럼·소개서 공통)

- **보장 금지**: "상위노출 보장", "순위 보장", "1위 보장", "효과 보장" 같은 말은 경고 문맥에서도 쓰지 않고 "약속"으로 씁니다(`tools/check_columns.py`가 막음).
- **근거 없는 숫자 금지**: 통계·평균 금액·법정 금액은 서로 다른 출처 두 곳 이상에서 확인된 것만. 한 곳뿐이면 빼거나 "보도가 있었다" 수준으로.
- **권유 금지**: 리워드·트래픽 작업, 가짜 리뷰, 손님인 척하는 글, 검색어 조작.
- 업종 광고 규칙을 지킵니다: 병원(치료경험담·사전심의), 학원(교습비·합격 실적), 식당(가격·원산지 표시) 등.
- 문장은 합니다체, 짧고 쉽게. 번역투·과장 표현을 피합니다.

## 6. 칼럼 — 매일 2편 (예약 작업, 매일 14:37 한국 시간)

- 순서: **`content/COLUMN_DAILY.md`** 그대로. 주제는 **`content/column-queue.md`**에서 위에서부터 `대기` 2개.
- 원고는 `content/columns/batch-13.json`에 추가 → `content/keywords-100.json`에 등록 → 빌드·점검(7번) → 대기열 줄을 `발행 YYYY-MM-DD /columns/<slug>`로.
- 원고 형식: 첫 문단 직답, 소제목(h2) 4~6개, 표나 목록, 기준일 안내 문단(`<p class="note">`), "참고한 자료"(실제로 읽은 글만), 사이트 안 관련 칼럼 링크 2~3개, 한 줄 답 150자 이하.
- **출처 규칙**: 이 작업 환경은 naver.com·law.go.kr·ftc.go.kr 접속이 막혀 있습니다. 읽지 못한 공식 문서는 참고 자료에 넣지 말고 본문 끝 안내에 "확인할 곳"으로만 적습니다.
- 기존 글과 겹치는 주제는 쓰지 않고 `보류: 이유`로 바꿉니다. 대기 주제가 떨어지면 대표님께 새 주제가 필요하다고 알립니다.
- 커밋 파일: `content/columns/batch-13.json content/keywords-100.json content/column-queue.md columns/ sitemap.xml llms.txt index.html worker/admin-data.json`

## 7. 빌드·도구 — 생성 파일은 직접 고치지 않기

```
python3 tools/build_columns.py      # 원고 → columns/*.html, 목록·허브·RSS·sitemap·llms.txt·홈 칼럼 수, 관리자 데이터
python3 tools/build_charts.py       # content/charts.json → 페이지 속 차트
python3 tools/build_assets.py       # Tailwind CSS, ?v= 캐시 버전, FAQ 구조화 데이터 맞추기
python3 tools/check_columns.py --since 2026-11-19   # 발행 전 점검 — 실패하면 올리지 않음
```

- `columns/*.html`, `worker/admin-data.json`, `sitemap.xml`의 칼럼 부분은 **생성 결과**입니다. 고칠 일이 있으면 원고(JSON)나 생성기(`tools/`)를 고치고 다시 빌드합니다. 생성기를 고쳤다면 빌드 결과까지 함께 커밋합니다.
- 소개서 PDF: `content/brochure/brochure.html` → `python3 tools/build_brochure.py` → `assets/brochure/NOAH-brochure.pdf`.
- 화면 확인은 Playwright(휴대폰 390px·PC 1280px)로 찍어 봅니다. 가로 스크롤이 생기면 안 됩니다.

## 8. 관리자 화면 `/admin`

- 칼럼 대기 주제·원고·발행 기록을 보는 화면. 로그인 화면 + 서명 쿠키(최대 8시간), 로그아웃 버튼.
- 화면·데이터는 **워커 안에만** 있습니다(`worker/`). 정적 파일(`admin/` 폴더 등)로 만들지 않습니다.
- 비밀번호는 Cloudflare Secret `ADMIN_PASSWORD`(12자 이상). 없으면 "이 화면은 잠겨 있습니다"만 나옵니다. 설정법: `ADMIN_SETUP.md`.
- 워커를 고치면 `npx wrangler@4 dev`로 띄워 로그인 전·후, 틀린 비밀번호, 로그아웃, 사이트 다른 페이지·리다이렉트까지 확인한 뒤 올립니다. 푸시하면 "관리자 잠금 점검"이 실제 사이트에서 다시 확인합니다.

## 9. 측정·분석

- GA4·Clarity·광고 픽셀은 `assets/js/tags.js` 한곳에서 관리, 전환 이벤트·AI 유입(`ai_referral`)·신청서 유입 경로(`assets/js/attrib.js`)가 들어 있습니다.
- 대표님이 GA4·Cloudflare에서 하실 설정: `content/analytics-setup.md`. 주간 측정 기록: `content/seo-measure.md`.

## 10. 자동 점검 (GitHub Actions)

| 워크플로 | 언제 | 무엇 |
|---|---|---|
| IndexNow | 페이지가 바뀐 푸시, 배포 성공 뒤 | 바뀐 주소를 빙·네이버 등에 알림 |
| 관리자 잠금 점검 | 워커 변경 푸시 · 매주 월 | 로그인 없이 `/admin` 화면·데이터가 안 나오는지 |
| 사이트 보안 점검 | 매주 월 · 수동 | HTTPS·TLS·인증서·보안 헤더·노출 파일·DNS |
| SEO 측정 | 매주 월 | Lighthouse(모바일), 측정 태그 ID ↔ CSP·처리방침 일치, 크롤러 응답, 필수 경로 HTTPS |

실패나 경고가 나오면 원인을 찾아 고치거나, 대시보드 설정이면 대표님께 할 일로 알립니다.

## 11. 작업 환경 메모 (Claude 클라우드 세션)

- 이 환경에서는 실제 사이트(noahhomepage.co.kr)·네이버·법령 사이트에 직접 접속이 안 됩니다. 실제 사이트 확인은 GitHub Actions에서 하고(`gh api`로 실행 기록 읽기), 사실 확인은 웹 검색 결과를 서로 맞춰 봅니다.
- 프로세스는 `pkill`로 한꺼번에 끄지 않고 pid로 하나씩 끕니다.
- GitHub는 `gh api`(REST)로만 다룹니다.

## 12. 대표님께 보고할 때

- 한국어, 쉬운 말. 한 일 → 확인한 것 → 확인하지 못한 것/빼거나 낮춘 것 → 대표님이 하실 일 → 남은 일 순서.
- 출처를 쓴 작업은 마지막에 참고한 링크를 붙입니다.
- 대표님이 하실 일은 "어느 화면 → 어느 메뉴 → 무엇을 입력"까지 적습니다.

## 13. 대표님 쪽에 남아 있는 일 (2026-12-08 기준)

- 보안 작업(계정 2단계 인증, `ADMIN_PASSWORD`, 폼 스크립트 강화판, SPF·DMARC, DNSSEC, 로그인 시도 제한, GitHub 비밀값 차단) — 단계별 지침 **`SECURITY_TODO.md`**
- GA4 설정(보관 기간·전환 표시·맞춤 측정기준·AI 검색 채널) — `content/analytics-setup.md`
- 외부 등록처 가격 149,000원으로 고치기(크몽·스마트플레이스·구글 비즈니스)
- 정할 것: 가격 페이지 AI 상위노출 옵션의 "llms.txt 관리" 항목을 뺄지 보조 작업으로 둘지(구글은 llms.txt를 쓰지 않는다고 밝힘)

## 문서 지도

| 문서 | 내용 |
|---|---|
| `content/COLUMN_DAILY.md` | 칼럼 하루 2편 작업 순서 |
| `content/column-queue.md` | 칼럼 주제 대기열 |
| `content/backlog.md` | 질문 백로그·보강할 칼럼 |
| `tools/build_columns.md` | 칼럼 빌더 설계(검색 노출) |
| `content/pricing-review.md` | 가격 결정과 변경 이력 |
| `content/analytics-setup.md` | 방문·광고 성과 측정 설정 |
| `content/seo-measure.md` | 주간 SEO 측정 기록 |
| `content/security-check.md` | 보안 점검 결과 |
| `SECURITY_TODO.md` | 대표님 보안 작업 지침(단계별) |
| `content/cowork-security-prompt.md` | 보안 설정 작업 지시서(Claude Cowork에게 맡길 때) |
| `ADMIN_SETUP.md` | 관리자 화면 비밀번호·구조 |
| `APPSSCRIPT_SETUP.md` | 폼 접수용 구글 앱스 스크립트 |
| `CLOUDFLARE_DEPLOY.md` | Cloudflare 배포 안내 |
| `content/cowork-nicepay-prompt.md` | 결제(NicePay) 연동 작업 안내 |
