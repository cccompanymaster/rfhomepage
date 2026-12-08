# 사이트 보안 — 대표님 작업 지침

**대표님이 직접 하셔야 하는 일**만 순서대로 모았습니다. 사이트 코드 쪽 보안은 제가 이미 해 두었고(2026-12-08 점검 결과: `content/security-check.md`), 아래 일들은 대표님 계정으로 로그인해야 할 수 있는 일입니다.

- 위에서부터 하시면 됩니다. 1~4번이 중요하고, 모두 합쳐 1시간 정도 걸립니다.
- 메뉴 이름은 서비스 화면 개편으로 조금 다를 수 있습니다. 못 찾으시면 보이는 화면 이름을 알려 주세요.
- 비밀번호·인증 코드·키 값은 **채팅이나 메일로 보내지 마세요.** 제가 몰라도 되게 만들어 두었습니다.
- 다 하시면 "보안 작업 끝났어"라고만 말씀해 주세요. 제가 실제 사이트에서 다시 점검해 결과를 알려 드립니다.
- 직접 하기 번거로우면 **Claude Cowork**(데스크톱 앱)에 `content/cowork-security-prompt.md`(작업 지시서)를 붙여 넣어 맡기셔도 됩니다. 비밀번호·인증 코드 입력 단계에서는 Cowork가 멈추고 대표님께 넘깁니다.

## 한눈에 보기

| 순서 | 할 일 | 걸리는 시간 | 왜 |
|---|---|---|---|
| 1 | 계정 4곳에 2단계 인증 켜기 | 15분 | 계정 하나만 털려도 사이트·도메인·메일을 통째로 넘겨주게 됩니다 |
| 2 | 관리자 화면 비밀번호 넣기 | 5분 | 지금은 비밀번호가 없어 관리자 화면이 잠긴 채입니다 |
| 3 | 상담·주문 폼 스크립트를 보안 강화판으로 바꾸기 | 10분 | 예전 코드는 남이 대표님 Gmail로 스팸을 보내게 악용할 수 있습니다 |
| 4 | 메일 사칭 막기 (SPF·DMARC) | 5분 | 지금은 누구나 `@noahhomepage.co.kr` 주소로 가짜 메일을 보낼 수 있습니다 |
| 5 | DNSSEC 켜기 | 10분 (+반영 1~2일) | 사이트 주소를 가짜 서버로 돌려놓는 공격을 막습니다 |
| 6 | 관리자 로그인 시도 횟수 제한 | 5분 | 비밀번호를 무작정 맞혀 보는 시도를 막습니다 |
| 7 | GitHub 비밀값 올리기 차단 켜기 | 3분 | 실수로 키가 공개 저장소에 올라가는 것을 막습니다 |
| 8 | 확인만 하기 | 5분 | 켜져 있어야 할 것이 켜져 있는지 |

---

## 1. 계정 4곳에 2단계 인증 켜기 (15분)

사이트는 아래 4개 계정 중 하나만 뚫려도 넘어갈 수 있습니다. 휴대폰 인증 앱(구글 OTP·Microsoft Authenticator 등)을 쓰는 방식을 권합니다. 켤 때 나오는 **백업 코드는 종이에 적거나 안전한 곳에 저장**해 두세요(휴대폰을 잃어버렸을 때 필요).

| 계정 | 가는 길 |
|---|---|
| **Cloudflare** (사이트·DNS) | dash.cloudflare.com → 오른쪽 위 사람 아이콘 → **My Profile** → **Authentication** → **Two-Factor Authentication** → 켜기 |
| **GitHub** (사이트 코드) | github.com → 오른쪽 위 프로필 사진 → **Settings** → **Password and authentication** → **Two-factor authentication** → **Enable** |
| **Google** (Gmail·구글 시트·앱스 스크립트·GA4) | myaccount.google.com → **보안** → **2단계 인증** → 사용 |
| **도메인 등록 업체** (가비아 등, noahhomepage.co.kr을 산 곳) | 업체 로그인 → 회원정보/보안 설정 → 2단계 인증(OTP) 켜기. 같은 곳에서 **도메인 이전 잠금(Transfer Lock)**과 **자동 연장**도 켜 두세요 |

## 2. 관리자 화면 비밀번호 넣기 (5분)

1. dash.cloudflare.com → 왼쪽 **Workers & Pages** → **rfhomepage**
2. 위쪽 **Settings** → **Variables and Secrets** → **+ Add**
3. **Type: Secret** (꼭 Secret) / **Variable name: `ADMIN_PASSWORD`** / **Value: 12자 이상 비밀번호**
   - 다른 곳에서 쓰지 않는 비밀번호. 예) 서로 관계없는 단어 3~4개를 이어 붙인 긴 문장
   - 휴대폰 메모가 아니라 비밀번호 관리 앱(구글 비밀번호 관리자 등)에 저장
4. **Deploy** 누르기
5. https://noahhomepage.co.kr/admin/ 에 들어가 **로그인 화면**이 나오면 정상 → 비밀번호로 로그인

- 로그인은 8시간 또는 브라우저를 닫을 때까지 유지됩니다. 다 보면 오른쪽 위 **로그아웃**.
- 같이 쓰는 컴퓨터에서는 브라우저가 "비밀번호 저장"을 물어도 저장하지 마세요.

## 3. 상담·주문 폼 스크립트를 보안 강화판으로 바꾸기 (10분)

자세한 화면은 `APPSSCRIPT_SETUP.md` 맨 위 **"보안 강화판으로 바꾸기"**에 있습니다. 요약:

1. 폼 접수용 구글 시트 → **확장 프로그램 → Apps Script**
2. 코드 맨 위 `NOTIFY_EMAIL` 값을 메모
3. 코드를 **전부 지우고** `APPSSCRIPT_SETUP.md` 2단계의 새 코드를 통째로 붙여 넣기 → `NOTIFY_EMAIL`을 메모한 값으로 되돌리고 **저장**
4. 함수 목록에서 `testSecurity` → **▶ 실행** → 운영자 메일에 `<b>굵게</b>`가 글자 그대로 보이면 정상
5. **배포 → 배포 관리 → 연필(편집) → 버전: 새 버전 → 배포**
   - ⚠️ **"새 배포"를 누르면 안 됩니다.** 웹 앱 주소가 바뀌어 사이트 폼이 끊깁니다.
6. 사이트에서 소개서 받기를 한 번 해 보고 메일이 오는지 확인

## 4. 메일 사칭 막기 — SPF·DMARC (5분)

지금 이 도메인으로는 메일을 보내지 않으니(대표님 메일은 Gmail 주소), "이 도메인 이름으로 오는 메일은 모두 가짜"라고 선언해 두는 것입니다. 대표님 Gmail 송수신에는 아무 영향이 없습니다.

1. dash.cloudflare.com → **noahhomepage.co.kr** → 왼쪽 **DNS** → **Records** → **Add record**
2. 첫 번째: **Type `TXT`** / **Name `@`** / **Content `v=spf1 -all`** / TTL Auto → **Save**
3. 두 번째: **Type `TXT`** / **Name `_dmarc`** / **Content `v=DMARC1; p=reject;`** / TTL Auto → **Save**

- 나중에 `@noahhomepage.co.kr` 이메일을 만들면(네이버웍스·구글 워크스페이스 등) 그 서비스 안내대로 이 두 값을 바꿔야 합니다. 그때 말씀해 주세요.

## 5. DNSSEC 켜기 (10분 + 반영 1~2일)

두 곳에서 해야 합니다. **Cloudflare에서 먼저 켜고 → 나온 값을 도메인 업체에 넣는** 순서입니다.

1. **Cloudflare**: dash.cloudflare.com → **noahhomepage.co.kr** → **DNS** → **Settings** → **DNSSEC** → **Enable DNSSEC**
2. 창에 나오는 **DS 레코드** 값들을 그대로 둡니다(창을 닫아도 DNSSEC 칸의 **DS record**를 누르면 다시 볼 수 있음)
   - Key Tag(숫자), Algorithm **13**, Digest Type **2**, Digest(긴 글자)
3. **도메인 등록 업체**(가비아 등) → 도메인 관리 → noahhomepage.co.kr → **DNSSEC 설정**(또는 DS 레코드 관리) → 위 값을 칸에 맞춰 입력 → 저장
   - Algorithm 칸에 13이 없으면 "ECDSA P-256 SHA-256"을 고릅니다
   - 메뉴를 못 찾으면 업체 고객센터에 "co.kr 도메인에 Cloudflare DNSSEC DS 레코드를 등록하고 싶다"고 문의
4. 1~2일 뒤 Cloudflare DNSSEC 칸이 **Active(활성)**가 되면 끝

- ⚠️ 나중에 네임서버를 Cloudflare가 아닌 곳으로 옮길 때는 **도메인 업체에서 DS 레코드를 먼저 지워야** 사이트가 끊기지 않습니다.

## 6. 관리자 로그인 시도 횟수 제한 (5분)

1. dash.cloudflare.com → **noahhomepage.co.kr** → **Security** → **Security rules**(또는 **WAF**) → **Rate limiting rules** → **Create rule**
2. 이름: `admin login`
3. 조건: **Field `URI Path`** / **Operator `equals`** / **Value `/admin/login`**
4. 같은 **IP** 기준, **요청 5회 / 기간 10초**, 동작 **Block**, 차단 시간 **10초**(무료 요금제에서 고를 수 있는 값)
5. **Deploy**

- 무료 요금제는 이런 규칙을 1개 만들 수 있습니다. 관리자 화면은 틀린 비밀번호에 응답을 일부러 늦추고 있어서, 이 규칙까지 있으면 무작정 맞혀 보기가 사실상 어렵습니다.

## 7. GitHub 비밀값 올리기 차단 켜기 (3분)

1. github.com/cccompanymaster/rfhomepage → **Settings** → 왼쪽 **Security** 아래 **Advanced Security**(또는 **Code security**)
2. **Secret Protection** → **Enable** (공개 저장소는 무료)
3. 같은 화면 **Push protection** → **Enable**

## 8. 확인만 하기 (5분)

- **Cloudflare → noahhomepage.co.kr → Security → WAF(또는 Security rules) → Managed rules**: "Cloudflare Free Managed Ruleset"이 **켜짐**인지
- **Cloudflare → My Profile → API Tokens**: 모르는 토큰이 있으면 지우기. 단, **"Workers Builds"가 들어간 토큰은 지우지 마세요**(자동 배포용)
- **Cloudflare → Manage Account → Members**: 모르는 사람이 없는지
- **Bot Fight Mode**(Security → Bots)는 켜기 전에 말씀해 주세요. 검색엔진·AI 검색 수집이나 자동 점검까지 막는 일이 생길 수 있어 함께 확인하는 편이 안전합니다.

## 다 하신 뒤

"보안 작업 끝났어"라고 말씀해 주시면 제가 실제 사이트에서 다시 확인합니다.

| 확인 항목 | 어떻게 |
|---|---|
| 관리자 로그인 화면이 나오는지, 로그인 없이 데이터가 안 나오는지 | 관리자 잠금 점검 |
| SPF·DMARC 기록이 보이는지 | 사이트 보안 점검(DNS) |
| DNSSEC(DS)가 보이는지 | 사이트 보안 점검(DNS) — 반영까지 1~2일 |

1·3·7·8번(계정 2단계 인증, 폼 스크립트, GitHub 설정, 대시보드 확인)은 밖에서 확인할 수 없어서 대표님 화면에서만 확인됩니다.
