# MY WAY 조건 해석 API

Cloudflare Worker가 길찾기 문장, 보행 취향, 도착 후 피드백에서 경로 조건을 추출합니다. 지도 표시와 경로 계산은 브라우저에서 처리합니다.

| 환경 | 앱 주소 | 요청 주소 |
| --- | --- | --- |
| 로컬 | `http://localhost:8787/` | `http://localhost:8787/conditions` |
| 운영 | `https://dkfljglsd.github.io/myway/` | `https://myway-conditions.khb100100.workers.dev/conditions` |

**운영 Worker는 이미 배포되어 있습니다.** 로컬 개발과 화면 수정은 아래 로컬 실행 절차만 따르면 됩니다.

## 로컬 실행

저장소 루트에서 `npm start`를 실행하면 개발용 Worker가 시작됩니다. OpenAI를 직접 호출할 때만 [로컬 API 키](../README.md#google-지도와-openai-연결하기)가 필요합니다.

Worker 자동 테스트는 OpenAI 응답을 모의 데이터로 대체합니다.

```sh
node --test worker/worker.test.mjs
```

개발 서버에 직접 요청할 때는 `Origin`을 포함하세요. 아래 예제는 `worker/.dev.vars.dev`에 등록한 키로 OpenAI를 호출합니다.

```sh
curl -i http://localhost:8787/conditions \
  -H 'Origin: http://localhost:8787' \
  -H 'Content-Type: application/json' \
  --data '{"text":"유성온천역까지 밝은 길로, 5분 더 걸려도 돼","places":true}'
```

## 요청과 응답

`POST /conditions`에 JSON을 보냅니다.

| 필드 | 형식 | 용도 |
| --- | --- | --- |
| `text` | 문자열, 필수 | 해석할 문장. 공백만 있는 입력은 허용하지 않으며 최대 500자입니다. |
| `places` | 불리언 | 출발지와 도착지도 추출할 때 `true` |
| `feedback` | 불리언 | 도착 후 피드백을 해석할 때 `true` |
| `current.conds` | 객체 | 현재 선택한 조건과 중요도. 예를 들어 `{"bright":3}` |
| `current.max_extra_minutes` | 정수 또는 `null` | 최단 시간에 더해 허용할 시간. 0~15분 |

`places`와 `feedback`의 기본값은 모두 `false`입니다. 두 필드를 동시에 `true`로 보낼 수 없습니다.

성공하면 `changes`, `max_extra_minutes`, `unsupported`를 반환합니다. `places`가 켜져 있으면 `origin`과 `destination`도 포함합니다. `changes`의 각 값은 양수와 음수로 선호 방향을, 절댓값 1~3으로 강도를 나타냅니다. `0`은 조건 해제, `null`은 기존 조건 유지입니다.

## 운영 배포

운영 담당자가 Worker 코드나 설정을 변경했을 때만 진행합니다. GitHub Pages 배포와 별개이며, 배포 대상은 `myway-conditions`입니다. 아래 명령은 저장소 루트에서 시작합니다.

```sh
cd worker
npx wrangler@4 whoami
npx wrangler@4 deploy --dry-run --outdir .wrangler/check
```

로그인이 필요하면 `npx wrangler@4 login`을 실행하세요. 운영 키를 처음 등록하거나 교체할 때만 다음 명령으로 입력합니다.

```sh
npx wrangler@4 secret put OPENAI_API_KEY
```

운영 계정과 대상을 확인한 뒤 배포합니다. `--env dev`는 로컬 실행용입니다.

```sh
npx wrangler@4 deploy
```

Worker 주소가 바뀌면 [index.html](../index.html)의 `myway-conditions-url`에 새 주소와 `/conditions` 경로를 넣으세요. Pages 도메인이 바뀌면 같은 파일의 `conditionsUrl` 출처 검사와 [wrangler.toml](wrangler.toml)의 `APP_ORIGIN`을 함께 변경하세요. 출처에는 경로와 마지막 슬래시를 넣지 않습니다.

## 오류 확인

앱에서 `/conditions` 요청이 보이지 않으면 일반 검색창에 목적지와 조건을 한 문장으로 입력했는지 확인하세요. `demo=walk`는 문장 해석을 건너뜁니다.

개발 서버에서 OpenAI 키가 없어 `503`이 반환되면 브라우저가 [로컬 Ollama](../README.md#ollama-연결하기)를 시도합니다. 브라우저가 Ollama에 직접 요청하므로 `curl`로 Worker만 호출하면 Ollama 응답은 받을 수 없습니다.

| 응답 | 확인할 항목 |
| --- | --- |
| `400` | 문장 길이, 조건 이름, 중요도, `places`와 `feedback`의 조합 |
| `403` | 요청의 `Origin`과 해당 환경의 `APP_ORIGIN` 일치 여부. 로컬은 `localhost`로 접속 |
| `413` / `415` | 본문 크기 8,192바이트 이하, `Content-Type: application/json` |
| `429` | Worker 요청 제한 또는 OpenAI 요청 한도. 잠시 후 재시도 |
| `502` / `504` | Cloudflare 로그에서 `MYWAY_AI`가 기록한 실패 단계와 응답 코드 확인 |
| `503` | 해당 환경의 `OPENAI_API_KEY`와 `LIMIT` 바인딩 확인 |
