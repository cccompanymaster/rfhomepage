# 관리자 화면(/admin) — 칼럼 대기 주제·원고 확인

주소: **https://noahhomepage.co.kr/admin/**

| 탭 | 보이는 것 |
|---|---|
| 대기 주제 | 다음에 쓸 주제와 예상 발행일(하루 2편 기준), 대표 키워드, 쓸 때 주의 |
| 원고 | 칼럼 전체 — 검색·분류·정렬, 누르면 한 줄 답·태그·참고한 자료·사이트 안 링크·본문 미리보기 |
| 발행 기록 | 대기열에서 발행된 주제와 실제 제목 |
| 보류·메모 | 보류한 주제와 이유, 대기열 메모 |

## 처음 한 번 — 비밀번호 넣기 (5분)

비밀번호는 저장소(공개)에 두지 않고 Cloudflare에만 넣습니다. 넣기 전에는 관리자 화면이 열리지 않습니다("관리자 비밀번호가 아직 설정되지 않았습니다").

1. https://dash.cloudflare.com 로그인 → 왼쪽 **Workers & Pages** → **rfhomepage**
2. 위쪽 **Settings(설정)** → **Variables and Secrets(변수 및 비밀)** → **+ Add(추가)**
3. **Type: Secret(비밀)**, **Variable name: `ADMIN_PASSWORD`**, **Value: 12자 이상 비밀번호**
   - 다른 곳에서 쓰지 않는 비밀번호로. 예) 단어 3~4개를 이어 붙인 긴 문장
   - 반드시 **Secret**으로 넣으세요. (일반 변수는 다음 배포 때 지워질 수 있습니다)
4. **Deploy(배포)** 누르기
5. https://noahhomepage.co.kr/admin/ 접속 → 브라우저 로그인 창에 **아이디 `admin`**, 방금 넣은 비밀번호

- 아이디를 바꾸고 싶으면 같은 곳에 Secret `ADMIN_USER` 를 추가합니다.
- 비밀번호를 잊었거나 바꾸려면 3번에서 값을 새로 넣고 배포하면 됩니다.

## 어떻게 지켜지나

- `/admin` 주소만 작은 워커(`worker/index.js`)가 받아서 비밀번호를 확인한 뒤 보여 줍니다. 나머지 사이트는 예전과 똑같이 정적 파일로 나갑니다.
- 관리자 화면과 데이터는 정적 파일이 아니라 워커 안에 들어 있어, 다른 주소로 우회해 볼 수 없습니다. 원고 원본(`content/`)은 여전히 사이트에 올라가지 않습니다.
- 응답마다 `noindex`·`no-store` — 검색엔진에 나오지 않고 브라우저에도 남지 않습니다.
- 더 강하게 잠그고 싶으면(선택): Cloudflare **Zero Trust → Access → Applications**에서 `noahhomepage.co.kr/admin*` 을 추가하고 대표님 이메일만 허용하면, 비밀번호 앞에 이메일 인증 코드 단계가 한 번 더 붙습니다.

## 데이터는 언제 바뀌나

- `python3 tools/build_columns.py`가 돌 때마다 `worker/admin-data.json`을 새로 만듭니다(매일 칼럼 예약 작업 포함). 푸시 → Cloudflare 배포가 끝나면 화면에 반영됩니다.
- 화면 오른쪽 위 "데이터 기준" 시각이 마지막으로 만든 시각입니다.
- '보완할 점'은 발행 점검(`tools/check_columns.py`)과 같은 기준의 요약입니다. 2026-11-19 이후 글은 분량·출처 링크까지, 그 전 글은 한 줄 답·소제목·표/목록만 봅니다.

## 관련 파일

| 파일 | 하는 일 |
|---|---|
| `worker/index.js` | `/admin` 비밀번호 확인 + 화면·데이터 응답 |
| `worker/admin.html` | 관리자 화면 |
| `worker/admin-data.json` | 대기열·원고 묶음 (자동 생성 — 직접 고치지 않음) |
| `tools/build_admin.py` | 위 데이터를 만드는 도구 |
| `wrangler.toml` | `main`·`run_worker_first` 로 `/admin` 만 워커에 연결 |
