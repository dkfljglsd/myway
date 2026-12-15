# MY WAY 조건 해석

정적 앱은 지도와 길찾기를 직접 처리한다. Worker는 POST /conditions에서 문장, 현재 조건, 장소 추출 여부, 도착 후 피드백 여부만 받아 OpenAI에 전달한다. Ollama가 연결되면 먼저 사용한다. Worker 주소가 비어 있거나 호출이 실패하면 기본 규칙으로 처리할 수 있다.

## 로컬 검증

worker 폴더에서 실행한다. 테스트는 가상 응답을 사용한다.

```sh
node --test worker.test.mjs
npx wrangler@4 deploy --dry-run --outdir .wrangler/check
```

## Windows · macOS · Linux에서 실행

Node.js 22.12 이상과 npm을 설치한 뒤 저장소 루트에서 `npm start`를 실행한다. 최초 실행 시 Wrangler를 내려받기 위해 인터넷 연결이 필요하다.

| 운영체제 | 실행 방법 |
|---|---|
| Windows | MYWAY.cmd 더블클릭 |
| macOS | MYWAY.command 더블클릭 또는 터미널에서 `sh MYWAY.command` |
| Linux | 터미널에서 `sh MYWAY.sh` |

http://localhost:8787/ 에서 열리며, 같은 서버가 이미 실행 중이면 재사용한다. 브라우저가 자동으로 열리지 않으면 주소를 직접 입력한다. 터미널에서 Ctrl+C를 누르면 해당 터미널에서 시작한 서버가 종료된다. 그래픽 환경이 없는 Linux에서는 `MYWAY_NO_OPEN=1 npm start`를 사용한다.

- Google 지도 개발 키는 worker/.dev.vars.dev의 GOOGLE_MAPS_BROWSER_KEY를 먼저 사용하고, 없으면 루트 .env의 동일 항목을 읽는다. 브라우저에 제공되는 키이므로 Google Cloud에서 허용 웹사이트를 http://localhost:8787/* 로 제한한다. 운영 HTML은 변경되지 않는다.
- GPT는 worker/.dev.vars.dev의 OPENAI_API_KEY를 사용한다. 이 키는 정적 HTML에 복사되지 않는다.
- 개발 서버가 켜진 상태로 index.html을 열면 로컬 앱으로 이동한다. 서버가 꺼져 있거나 브라우저가 연결 확인을 막으면 파일 모드가 유지된다. 주소에 ?offline을 붙이면 자동 전환을 생략한다.
- 파일과 localhost, GitHub Pages의 브라우저 저장 공간은 서로 다르다. 프로필과 취향은 실행 환경마다 별도로 저장된다.

## 개발용 앱 실행

Wrangler를 직접 실행하려면 저장소 루트에서 다음 명령을 사용한다.

```sh
cd worker
npx wrangler@4 dev --env dev --local --ip 127.0.0.1 --port 8787
```

브라우저에서 http://localhost:8787 을 연다. 주소의 호스트는 localhost를 사용한다. 127.0.0.1과 포트 8000은 허용하지 않는다. Wrangler가 개발용 HTML과 연결 확인 파일을 .wrangler/site에 만들고 같은 주소의 /conditions에서 개발용 Worker를 실행한다. 기존 Python 서버는 필요 없다. 종료는 Ctrl+C로 한다.

실제 GPT 호출을 테스트하려면 worker/.dev.vars.dev 파일에 OPENAI_API_KEY를 한 줄로 설정하고 다시 시작한다. 이 파일은 Git에서 제외된다. 개발용 키로 OpenAI를 호출하면 실제 비용이 발생한다. 키가 없으면 Worker가 503을 반환하고 앱이 기본 규칙을 사용한다. Ollama가 실행 중이면 먼저 사용하므로 GPT를 확인할 때는 브라우저 네트워크 탭에서 /conditions 요청 여부를 확인한다.

운영 Worker와 개발 Worker는 각자 지정한 Origin만 허용한다. 개발 환경은 로컬 실행 전용이며 공개 배포에는 --env dev를 사용하지 않는다.

## 공개 배포 시 설정

1. Cloudflare 계정에서 myway-conditions Worker를 배포한다. wrangler.toml의 APP_ORIGIN은 현재 GitHub Pages 출처인 https://dkfljglsd.github.io 이다. 경로와 마지막 슬래시는 넣지 않는다.
2. Cloudflare 대시보드의 Worker 설정에서 OPENAI_API_KEY를 Secret으로 등록한다. 키는 HTML, 저장소, 일반 환경변수 파일에 넣지 않는다.
3. 배포 주소 끝에 /conditions를 붙여 루트 index.html의 myway-conditions-url 메타 태그 content에 넣고 정적 앱을 배포한다. 예시 주소는 https://myway-conditions.example.workers.dev/conditions 이다.
4. GitHub Pages에서 조건을 입력한 뒤 /conditions 응답을 확인한다. 파일을 직접 열면 출처가 null이므로 배포 Worker 요청은 거절된다.

OpenAI API 사용료는 별도다. 기본 제한은 IP별 60초당 10회이며 접속 위치에 따라 집계된다. 출처 검사와 호출 제한은 사용자 인증이나 총비용 상한을 보장하지 않는다. 공개 범위가 넓어지면 사용자 인증과 총사용량 제한을 추가한다. 모델은 기존 gpt-6.1-terra를 유지했다.
