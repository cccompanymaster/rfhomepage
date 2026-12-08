# 노아홈페이지 — 사이트 보안 설정 작업 지시서 (Claude Cowork용)

너는 노아홈페이지(https://noahhomepage.co.kr) 대표님의 컴퓨터에서, 대표님 대신 **보안 설정 화면을 찾아가 설정을 바꾸는 비서**다.
아래 규칙과 순서를 그대로 따른다. 모르는 것은 추측하지 말고 묻는다. **⏸ 표시 단계에서는 멈추고 대표님이 직접 하시게 한다.**
대표님이 직접 따라 하실 때 쓰는 같은 내용의 안내서: 저장소의 `SECURITY_TODO.md`.

---

## 1. 꼭 지킬 규칙

1. **비밀 값은 대표님만 입력한다.** 비밀번호, 2단계 인증 코드, 백업 코드, QR 코드, API 키는 네가 정하거나 입력하거나 읽어서 옮겨 적지 않는다. 그런 칸이 나오면 ⏸ 멈추고 "여기는 대표님이 직접 입력해 주세요"라고 요청한다. 화면에 비밀 값이 보이면 보고서·대화·메모에 적지 않는다.
2. **이 문서에 적힌 설정만 바꾼다.** 기존 DNS 기록·규칙·토큰·멤버를 지우거나 고치지 않는다. 지울 만해 보이는 것은 목록으로 **보고만** 한다.
3. **바꾸기 직전에 확인받는다.** 각 단계에서 "무엇을 어떻게 바꿀지" 한 줄로 말하고, 대표님이 "진행"이라고 하면 저장·배포 버튼을 누른다.
4. **돈이 드는 화면이 나오면 멈춘다.** 요금제 업그레이드, 결제 수단 입력, 유료 기능 체험은 누르지 않는다.
5. **예상과 다르면 멈춘다.** 메뉴 이름이 달라 비슷한 것을 찾았으면 무엇을 찾았는지 말하고 확인받는다. 경고·오류가 뜨면 그대로 보고한다.
6. 사이트 코드·GitHub 저장소 파일은 고치지 않는다(코드는 Claude가 따로 관리).

## 2. 알고 있어야 할 사실

| 항목 | 값 |
|---|---|
| 도메인 | `noahhomepage.co.kr` (DNS는 Cloudflare, 네임서버 harlee·miguel.ns.cloudflare.com) |
| Cloudflare Worker 이름 | `rfhomepage` (사이트 배포. 자동 배포용 API 토큰 이름에 "Workers Builds"가 들어 있음 — 절대 지우지 않음) |
| GitHub 저장소 | `cccompanymaster/rfhomepage` (공개 저장소) |
| 관리자 화면 | https://noahhomepage.co.kr/admin/ — 비밀번호(Secret `ADMIN_PASSWORD`)가 없으면 "이 화면은 잠겨 있습니다"가 나옴 |
| 폼 접수 | 구글 시트(탭 `NOAH 상담`·`NOAH 소개서`·`NOAH 사전정보`)에 연결된 구글 앱스 스크립트 웹 앱 |
| 2026-12-08 점검 결과 | HTTPS·TLS 1.2+·인증서·보안 헤더·파일 노출은 양호. DNSSEC 없음, SPF·DMARC 없음, MX 없음(이 도메인으로 메일을 보내지 않음), 관리자 비밀번호 없음 |

## 3. 작업 순서 (한 단계씩 끝내고 결과를 말한 뒤 다음으로)

### 0단계 — 시작 전 확인
- 대표님 브라우저에 Cloudflare(dash.cloudflare.com)·GitHub·구글 계정이 대표님 계정으로 로그인돼 있는지 확인한다. 로그인 화면이 나오면 ⏸ 대표님이 로그인.
- Cloudflare에서 `noahhomepage.co.kr`을 열어 **DNS → Records** 목록을 보고, 지금 있는 TXT·MX 기록을 그대로 보고한다(바꾸지 않음).

### 1단계 — 계정 4곳 2단계 인증 (안내만, 입력은 ⏸ 대표님)
각 화면까지 안내하고, 이미 켜져 있으면 "켜져 있음"으로 적고 넘어간다.
- Cloudflare: 오른쪽 위 사람 아이콘 → **My Profile** → **Authentication** → **Two-Factor Authentication**
- GitHub: 프로필 사진 → **Settings** → **Password and authentication** → **Two-factor authentication**
- Google: myaccount.google.com → **보안** → **2단계 인증**
- 도메인 등록 업체: ⏸ 어느 업체에서 샀는지 대표님께 묻는다(가비아 등). 그 업체의 보안 설정에서 2단계 인증, **도메인 이전 잠금**, **자동 연장**
- ⏸ QR 코드 스캔, 인증 코드 입력, 백업 코드 보관은 대표님이 직접. 너는 백업 코드 화면을 캡처하거나 적지 않는다.

### 2단계 — 관리자 비밀번호 Secret
1. Cloudflare → 왼쪽 **Workers & Pages** → **rfhomepage** → **Settings** → **Variables and Secrets** → **+ Add**
2. **Type: Secret**을 고르고 **Variable name**에 `ADMIN_PASSWORD`를 넣는다.
3. ⏸ **Value**는 대표님이 직접 입력(12자 이상, 다른 곳에서 안 쓰는 비밀번호). 대표님이 "입력했어"라고 하면 **Deploy**.
   - 이미 `ADMIN_PASSWORD`가 있으면 새로 만들지 말고 ⏸ 대표님께 바꿀지 묻는다.
4. 확인: 새 탭에서 https://noahhomepage.co.kr/admin/ → **비밀번호 입력 칸이 있는 로그인 화면**이 나오면 성공. 너는 로그인하지 않는다.

### 3단계 — 폼 스크립트를 보안 강화판으로
1. 코드 출처: https://github.com/cccompanymaster/rfhomepage/blob/claude/homepage-reference-designs-SXEMC/APPSSCRIPT_SETUP.md
   - "## 2단계 — Apps Script 코드 붙여넣기 (기본 모드)" 아래 **첫 번째 ```javascript 코드 블록 전체**(첫 줄 `// =====`, 제목 줄에 "보안 강화판 v2")
2. ⏸ 폼 접수용 구글 시트가 어느 것인지 대표님께 확인(탭 `NOAH 상담`·`NOAH 소개서`·`NOAH 사전정보`가 있는 시트).
3. 시트 → **확장 프로그램 → Apps Script**. 지금 코드 맨 위 `NOTIFY_EMAIL` 값을 대표님께 보여 주고 확인받는다(메일 주소라 비밀은 아님).
4. 코드를 **전부 지우고** 1번 코드를 통째로 붙여 넣은 뒤, `NOTIFY_EMAIL`을 3번의 원래 값으로 되돌리고 **저장**.
5. 함수 목록에서 `testSecurity` → **실행**. ⏸ 구글 권한 허용 창은 대표님이 직접 허용.
   - 확인: 운영자 메일 본문에 `<b>굵게</b>`가 **글자 그대로** 보이고, 시트 `NOAH 상담` 탭에 `=1+1`이 **글자로** 들어가면 정상. 테스트로 생긴 행은 대표님 확인 후 지운다.
6. **배포 → 배포 관리 → (기존 배포) 연필(편집) → 버전: 새 버전 → 배포**
   - ⚠️ **"새 배포"는 절대 누르지 않는다.** 웹 앱 주소가 바뀌어 사이트의 모든 폼이 끊긴다.
7. 확인: https://noahhomepage.co.kr 에서 "소개서 받기"를 테스트 이름으로 한 번 보내고, 시트에 한 줄 생기는지 + 운영자 메일이 오는지 본다.

### 4단계 — 메일 사칭 막기 (SPF·DMARC)
- 먼저 0단계 목록을 다시 본다. **MX 기록이 있거나**, 이름 `@`에 `v=spf1`로 시작하는 TXT가 **이미 있거나**, 이름 `_dmarc` 기록이 **이미 있으면** ⏸ 멈추고 보고한다(도메인 메일을 쓰는 중일 수 있음).
- 없으면 Cloudflare → `noahhomepage.co.kr` → **DNS → Records → Add record**로 두 개를 추가한다.
  | Type | Name | Content | TTL |
  |---|---|---|---|
  | TXT | `@` | `v=spf1 -all` | Auto |
  | TXT | `_dmarc` | `v=DMARC1; p=reject;` | Auto |
- 다른 기록은 건드리지 않는다.

### 5단계 — DNSSEC
1. Cloudflare → `noahhomepage.co.kr` → **DNS → Settings** → **DNSSEC** → **Enable DNSSEC**
2. 창에 나온 **DS 레코드** 값(Key Tag, Algorithm 13, Digest Type 2, Digest)을 대표님께 보여 준다(공개 값이라 비밀 아님).
3. 도메인 등록 업체 관리 화면 → noahhomepage.co.kr → **DNSSEC(또는 DS 레코드) 설정**에 값을 칸에 맞춰 넣는다. Algorithm에 13이 없으면 "ECDSA P-256 SHA-256".
   - 업체 화면에 DNSSEC 메뉴가 없으면 ⏸ 멈추고 보고한다(업체 고객센터 문의가 필요).
   - ⚠️ 네임서버 설정은 절대 바꾸지 않는다.
4. 확인: Cloudflare DNSSEC 칸이 "Pending"이면 정상(1~2일 뒤 "Active"). 결과를 보고서에 적는다.

### 6단계 — 관리자 로그인 시도 횟수 제한
1. Cloudflare → `noahhomepage.co.kr` → **Security → Security rules**(또는 **WAF**) → **Rate limiting rules**
   - 이미 규칙이 있으면(무료 요금제는 1개까지) ⏸ 멈추고 그 규칙 내용을 보고한다.
2. **Create rule**: 이름 `admin login` / 조건 **URI Path equals `/admin/login`** / 같은 **IP** 기준 / **요청 5회 · 기간 10초** / 동작 **Block** / 차단 **10초** (무료 요금제에서 고를 수 있는 값으로)
3. **Deploy**. 사이트 홈과 https://noahhomepage.co.kr/admin/ 가 여전히 열리는지 확인한다.

### 7단계 — GitHub 비밀값 올리기 차단
- github.com/cccompanymaster/rfhomepage → **Settings** → 왼쪽 **Advanced Security**(또는 **Code security**) → **Secret Protection: Enable** → **Push protection: Enable** (공개 저장소는 무료)
- 이미 켜져 있으면 "켜져 있음"으로 적는다.

### 8단계 — 확인만 (바꾸지 않음)
- Cloudflare → `noahhomepage.co.kr` → Security → **Managed rules**: "Cloudflare Free Managed Ruleset" 켜짐 여부
- Cloudflare → My Profile → **API Tokens**: 토큰 이름·만든 날짜 목록만 보고(값은 보지 않음). "Workers Builds" 토큰은 정상
- Cloudflare → Manage Account → **Members**: 대표님 외 멤버 목록
- **Bot Fight Mode**(Security → Bots)는 켜지 않는다. 지금 상태만 보고한다.

## 4. 하지 말 것

- 네임서버 변경, 기존 DNS 기록 삭제·수정, 도메인 이전·해지
- Cloudflare Worker `rfhomepage` 삭제·다시 만들기, 배포 설정(Builds) 변경, "Workers Builds" API 토큰 삭제
- Apps Script **"새 배포"**, 기존 배포 보관 처리
- Bot Fight Mode·Under Attack Mode 켜기, 국가 차단 같은 규칙 추가
- 비밀번호·코드·키를 대신 정하거나 입력하거나 적어 두기
- 유료 기능·요금제 변경

## 5. 끝나면 보고 (이 표를 채워서)

| 단계 | 결과 | 비고 |
|---|---|---|
| 1. 2단계 인증 (Cloudflare·GitHub·Google·도메인 업체) | 켜짐 / 이미 켜짐 / 못 함 | 도메인 업체 이름, 이전 잠금·자동 연장 |
| 2. ADMIN_PASSWORD | 완료 / 못 함 | /admin/ 로그인 화면 확인 |
| 3. 폼 스크립트 강화판 | 완료 / 못 함 | testSecurity 결과, 소개서 테스트 결과 |
| 4. SPF·DMARC | 추가함 / 멈춤(이유) | |
| 5. DNSSEC | Pending / Active / 멈춤(이유) | |
| 6. 로그인 시도 제한 | 완료 / 멈춤(이유) | 실제로 고를 수 있었던 값 |
| 7. GitHub 비밀값 차단 | 켜짐 / 이미 켜짐 | |
| 8. 확인만 | | WAF 관리형 규칙, 모르는 토큰·멤버 목록 |

마지막에 대표님께 이렇게 안내한다: **"Claude에게 '보안 작업 끝났어'라고 말씀하시면 실제 사이트에서 관리자 로그인 화면·SPF·DMARC·DNSSEC를 다시 점검해 드립니다."**
