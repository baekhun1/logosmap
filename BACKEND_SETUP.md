# 백엔드(회원가입·공지사항·PDF 자료) 설정 가이드

이 문서는 `main`에 추가된 회원가입/로그인, 공지사항, PDF 자료 열람(워터마크) 기능을
**처음 배포하기 전에 한 번** 설정하는 절차입니다. 결제 연동은 아직 안 되어 있습니다
(PG사·구독 모델 미정 — `materials.price_krw`만 채워두면 "준비 중"으로 표시되고,
결제 버튼은 나중에 그 자리에 연결합니다).

## 0. 사전 준비

```bash
npx wrangler login
```
브라우저가 열리면 Cloudflare 계정으로 로그인·승인하세요.

## 1. D1 데이터베이스 생성

```bash
npx wrangler d1 create logosmap-db
```

실행하면 아래와 비슷한 출력이 나옵니다:

```
[[d1_databases]]
binding = "DB"
database_name = "logosmap-db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```

이 `database_id` 값을 복사해서 저장소 루트의 **`wrangler.jsonc`** 파일을 열고
`"REPLACE_WITH_D1_DATABASE_ID"` 부분을 그 값으로 바꿔주세요. 바꾼 뒤 커밋·푸시까지 해야
배포 시 반영됩니다.

## 2. 스키마 적용 (원격 D1에)

```bash
npm run db:migrate:remote
```

`migrations/0001_init.sql`에 있는 테이블(users/sessions/notices/materials/purchases)이
실제 Cloudflare D1에 만들어집니다. 테이블 구조를 나중에 바꾸게 되면, 새 `migrations/000N_*.sql`
파일을 추가하고 같은 방식으로(`wrangler d1 execute logosmap-db --remote --file=...`) 적용하세요.

## 3. R2 버킷 생성 (PDF 자료 저장소)

```bash
npx wrangler r2 bucket create logosmap-materials
```

`wrangler.jsonc`의 `r2_buckets[0].bucket_name`과 이름이 같아야 합니다 (기본값 그대로 쓰면 OK).

## 4. 공지사항 작성용 비밀키 설정

공지사항 작성 API(`POST /api/notices`)는 아무나 못 쓰게, 비밀키가 일치할 때만 허용합니다.

```bash
npx wrangler secret put ADMIN_TOKEN
```
원하는 임의의 긴 문자열을 입력하세요 (비밀번호처럼 안전하게 보관).

## 5. 배포

지금까지 해온 대로 `main`에 push하면 Cloudflare가 자동으로 `wrangler deploy`를 실행합니다.
**대시보드의 빌드/배포 명령 설정은 그대로 둬도 됩니다** — `wrangler.jsonc`에 적어둔 D1/R2
바인딩을 wrangler가 알아서 읽어서 배포합니다.

---

## 운영: PDF 자료 올리기

관리자(사장님)가 새 PDF 자료를 추가하는 절차입니다. 아직 관리자 화면이 없어서 CLI로 합니다.

**1) R2에 PDF 파일 업로드**
```bash
npx wrangler r2 object put logosmap-materials/<원하는-파일명>.pdf --remote --file=로컬경로/파일.pdf
```

**2) D1에 자료 정보 등록**
```bash
npx wrangler d1 execute logosmap-db --remote --command "INSERT INTO materials (id, subject_type, subject_id, title, r2_key, price_krw) VALUES ('<고유id>', 'place', '<PLACES의 id, 예: jerusalem>', '<제목>', '<원-1에서 올린 파일명>.pdf', <가격, 숫자>)"
```
- `subject_type`은 지명이면 `'place'`, 인물 여정이면 `'person'`
- `subject_id`는 `src/data/places.js`의 `id` 또는 `src/data/person-tabs.js`의 `id`
- `price_krw`를 비워두면(NULL) "구매 불가" 상태로 숨겨집니다 — 값을 넣으면 "준비 중"으로
  표시만 되고(결제 미연동), 실제 구매는 아직 안 됩니다.

**3) (결제 연동 전 임시) 특정 사용자에게 수동으로 자료 지급**
```bash
npx wrangler d1 execute logosmap-db --remote --command "INSERT INTO purchases (user_id, material_id, order_ref) VALUES ('<users.id>', '<material id>', 'manual')"
```
`user_id`는 `SELECT id FROM users WHERE email='...'`로 조회해서 넣으면 됩니다.

## 운영: 공지사항 작성

```bash
curl -X POST https://<배포된 도메인>/api/notices \
  -H "Content-Type: application/json" \
  -H "X-Admin-Token: <4번에서 설정한 값>" \
  -d '{"title":"제목","body":"내용","pinned":true}'
```

## 로컬에서 API까지 포함해서 테스트하기

`npm run dev`(Vite)는 프론트엔드만 돌립니다. `/api/*`까지 포함한 전체 동작을 로컬에서
보려면:

```bash
npm run build
npx wrangler dev --local
```
`--local`은 진짜 Cloudflare 자원을 안 건드리고 로컬 파일로 D1/R2를 흉내 냅니다. 로컬 D1에
스키마를 넣으려면 `npm run db:migrate:local`을 먼저 실행하세요.

## 다음에 결제를 연동할 때

- `materials.price_krw`가 있는 자료는 이미 "구매 자료" UI로 보일 준비가 되어 있습니다
  (`src/ui/materials-panel.js`).
- PG 선택 후에는 `worker/routes/materials.js` 근처에 결제 승인 후 `purchases` 테이블에
  행을 추가하는 webhook 핸들러만 추가하면 됩니다 — 나머지(열람 게이트, 워터마크)는 이미
  동작합니다.
