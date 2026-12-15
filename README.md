# MY WAY

대전 유성구의 도보 경로를 비교하는 지도 앱입니다. 목적지와 걷고 싶은 길의 조건을 한 문장으로 입력하면, 가장 빠른 경로와 추천 경로의 소요 시간과 보행 환경을 비교할 수 있습니다.

> 유성온천역까지 밝고 계단이 적은 길로 가고 싶어. 5분 더 걸려도 돼.

[GitHub Pages에서 열기](https://dkfljglsd.github.io/myway/) · [경로 비교 화면](https://dkfljglsd.github.io/myway/?compare=1) · [조건 10개로 바로 보기](https://dkfljglsd.github.io/myway/?compare=1&demo=walk)

## 로컬에서 실행하기

**운영용 Cloudflare Worker는 이미 배포되어 있습니다.** 로컬 개발에는 Cloudflare 계정이나 별도 배포가 필요 없습니다. `npm start`가 앱과 개발용 Worker를 함께 실행합니다.

Node.js 22.12 이상과 npm을 설치한 뒤 저장소를 내려받아 실행하세요.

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

## 경로 조건 해석 순서

| 실행 환경 | 조건을 해석하는 순서 |
| --- | --- |
| GitHub Pages | 운영 Worker의 OpenAI → 내장 규칙 |
| `http://localhost:8787` | 개발용 Worker의 OpenAI → 로컬 Ollama → 내장 규칙 |
| 파일 모드 | 로컬 Ollama → 내장 규칙 |

로컬에서는 운영 Worker의 키를 사용할 수 없습니다. OpenAI 키 없이 AI로 조건을 해석하려면 Ollama를 사용할 수 있습니다. GitHub Pages에서는 방문자의 컴퓨터에 있는 Ollama에 연결하지 않습니다.

### Ollama 연결하기

[Ollama](https://ollama.com/download)를 설치하고 실행한 뒤, 터미널에서 [앱이 사용하는 모델](https://ollama.com/library/qwen3:4b-instruct)을 한 번 내려받으세요.

```sh
ollama pull qwen3:4b-instruct
```

[설치된 모델 목록](http://localhost:11434/api/tags)에 `qwen3:4b-instruct`가 있는지 확인하세요. 연결할 수 없으면 Ollama 앱을 열거나 별도 터미널에서 [`ollama serve`](https://docs.ollama.com/cli)를 실행하세요.

OpenAI가 정상 응답하면 Ollama를 호출하지 않습니다. Ollama 연결만 확인하려면 다음 순서로 테스트하세요.

1. `worker/.dev.vars.dev`에서 `OPENAI_API_KEY`를 비워 둔 상태로 `npm start`를 실행합니다.
2. [기본 화면](http://localhost:8787/)에서 개발자 도구의 네트워크 탭을 열고 검색창에 위 예문을 입력합니다.
3. `POST /conditions`가 `503`을 반환한 뒤 Ollama의 `GET /api/tags`와 `POST /api/chat`이 차례로 성공하는지 확인합니다.

## Google 지도와 OpenAI 연결하기

로컬에서 필요한 기능의 키만 `worker/.dev.vars.dev`에 추가하고 개발 서버를 다시 시작하세요.

```dotenv
GOOGLE_MAPS_BROWSER_KEY=
OPENAI_API_KEY=
```

- `GOOGLE_MAPS_BROWSER_KEY`는 `http://localhost:8787/*`에서 사용할 수 있는 브라우저 키입니다. 이 파일에 없으면 루트 `.env`에서 읽습니다.
- `OPENAI_API_KEY`는 개발용 Worker가 읽습니다. Ollama만 사용할 때는 비워 두세요.

두 설정 파일은 Git에서 제외됩니다. GitHub Pages에서는 [index.html](index.html)의 `google-maps-browser-key`에 등록된 운영용 지도 키를 사용합니다. 운영용 OpenAI 키는 Cloudflare Worker의 Secret에만 저장합니다.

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

화면만 수정했다면 `index.html`을 `main`에 푸시한 뒤 [Actions](https://github.com/dkfljglsd/myway/actions)에서 해당 커밋의 `pages build and deployment` 결과를 확인하세요. 기존 운영 Worker를 그대로 사용합니다.

조건 해석 API를 변경한 경우에만 [Worker 운영 문서](worker/README.md#운영-배포)를 참고하세요.
