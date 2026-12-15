# MY WAY

대전 유성구의 도보 경로를 비교하는 지도 앱입니다. 목적지와 걷고 싶은 길의 조건을 한 문장으로 입력하면, 가장 빠른 경로와 추천 경로의 소요 시간과 보행 환경을 비교할 수 있습니다.

> 유성온천역까지 밝고 계단이 적은 길로 가고 싶어. 5분 더 걸려도 돼.

[GitHub Pages에서 열기](https://dkfljglsd.github.io/myway/) · [경로 비교 화면](https://dkfljglsd.github.io/myway/?compare=1) · [조건 10개로 바로 보기](https://dkfljglsd.github.io/myway/?compare=1&demo=walk)

## 로컬에서 실행하기

Node.js 22.12 이상과 npm이 필요합니다. 저장소를 처음 받았다면 아래 명령을 실행하세요.

```sh
git clone https://github.com/dkfljglsd/myway.git
cd myway
npm start
```

브라우저가 자동으로 열리지 않으면 [localhost:8787](http://localhost:8787/)에 접속하세요. 처음 실행할 때 `npx`가 Wrangler를 내려받습니다. 서버를 종료하려면 실행한 터미널에서 `Ctrl+C`를 누르세요.

Windows에서는 `MYWAY.cmd`, macOS에서는 `MYWAY.command`를 더블클릭해도 됩니다. Linux에서는 `sh MYWAY.sh`로 실행할 수 있습니다.

**API 키 없이도 실행할 수 있습니다.** 지도 키가 없으면 OpenStreetMap을 사용합니다. AI에 연결할 수 없으면 앱에 내장된 규칙으로 문장을 해석합니다. 지도와 실제 경로를 불러오려면 인터넷 연결이 필요합니다.

`index.html`을 직접 열면 실행 중인 개발 서버로 이동합니다. 서버가 꺼져 있으면 파일 모드로 열리며, 이때는 `/conditions`를 호출하지 않습니다.

## 화면별 테스트

| 로컬 주소 | 확인할 내용 |
| --- | --- |
| [기본 화면](http://localhost:8787/) | 첫 실행 안내, 프로필, 취향 설정, 검색 |
| [비교 화면](http://localhost:8787/?compare=1) | 추천 이유가 보이는 접힌 카드, 축소 시 가로등 숨김, 겹치는 조건 표시 |
| [기본 화면 데모](http://localhost:8787/?demo=walk) | 충남대학교에서 유성온천역까지 조건 10개로 경로 조회 |
| [비교 화면 데모](http://localhost:8787/?compare=1&demo=walk) | 같은 조건으로 카드 펼치기, 조건별 수치와 지도 비교 |

`compare=1`은 해당 URL에서만 적용됩니다. `demo=walk`는 시작 화면과 자연어 해석을 건너뜁니다. 문장 입력을 테스트할 때는 `demo`를 빼고 검색창에 위 예문을 입력하세요.

## Google 지도와 OpenAI 연결하기

필요한 기능의 키만 `worker/.dev.vars.dev`에 추가하고 개발 서버를 다시 시작하세요.

```dotenv
GOOGLE_MAPS_BROWSER_KEY=
OPENAI_API_KEY=
```

| 변수 | 로컬 개발 | GitHub Pages 운영 |
| --- | --- | --- |
| `GOOGLE_MAPS_BROWSER_KEY` | `worker/.dev.vars.dev`에서 읽고, 없으면 루트 `.env`에서 읽습니다. | [index.html](index.html)의 `google-maps-browser-key` 메타 태그 |
| `OPENAI_API_KEY` | `worker/.dev.vars.dev`에서 Worker가 읽습니다. | Cloudflare Worker의 `OPENAI_API_KEY` Secret |

Google 지도 키는 브라우저에 전달됩니다. 개발 키의 허용 웹사이트는 `http://localhost:8787/*`, 운영 키는 `https://dkfljglsd.github.io/*`로 설정하세요. OpenAI 키는 Worker에만 둡니다. 두 로컬 설정 파일은 Git에서 제외됩니다.

## 수정할 파일

| 파일 | 역할 |
| --- | --- |
| [index.html](index.html) | 화면, 지도, 도보 경로 탐색과 평가, 조건별 비교 |
| [worker/index.mjs](worker/index.mjs) | `POST /conditions` 요청 검증과 OpenAI 호출 |
| [worker/wrangler.toml](worker/wrangler.toml) | 개발·운영 환경, 허용 출처, 요청 제한 |
| [worker/prepare-dev.mjs](worker/prepare-dev.mjs) | 로컬 지도 키를 적용한 개발용 HTML 생성 |
| [worker/start-local.mjs](worker/start-local.mjs) | 개발 서버 실행과 기존 서버 재사용 |

화면을 수정할 때는 루트의 `index.html`을 편집하세요. `worker/.wrangler/site/`는 개발 서버가 다시 생성합니다.

## 테스트와 배포

```sh
npm test
```

실행기와 Worker의 자동 테스트입니다. OpenAI 응답은 모의 데이터로 대체합니다. 지도와 경로 선택은 위 데모에서 직접 확인하세요.

| 변경한 대상 | 배포 방법 | 배포 확인 |
| --- | --- | --- |
| 화면과 지도 | `main`에 푸시하면 GitHub Pages가 저장소 루트를 배포합니다. 별도 빌드는 없습니다. | [Actions](https://github.com/dkfljglsd/myway/actions)에서 해당 커밋의 `pages build and deployment` 성공 확인 |
| 조건 해석 API | [Worker 배포 절차](worker/README.md)에 따라 Cloudflare에 별도로 배포합니다. | 일반 검색창에서 예문을 입력하고 브라우저 네트워크 탭에서 `POST /conditions` 응답 확인 |

화면과 API의 요청 형식을 함께 바꾸면 기존 화면과도 호환되는 Worker를 먼저 배포하세요.
