-- D1 스키마: 회원/세션/공지사항/자료(PDF)/구매내역
-- 적용: npx wrangler d1 execute logosmap-db --file=migrations/0001_init.sql
--       (원격 적용 시 --remote 추가)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                 -- crypto.randomUUID()
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,         -- PBKDF2 해시 (base64)
  password_salt TEXT NOT NULL,         -- PBKDF2 솔트 (base64)
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,              -- 세션 토큰 (httpOnly 쿠키 값)
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  pinned INTEGER NOT NULL DEFAULT 0,   -- 1이면 상단 고정
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- PDF 자료 한 건당 한 행. subject_type/subject_id는 PLACES 또는 JOURNEY_PLACES의 id를 가리킨다
-- (예: subject_type='place', subject_id='jerusalem').
CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY,                 -- slug, 예: 'jerusalem-pack'
  subject_type TEXT NOT NULL CHECK (subject_type IN ('place','person')),
  subject_id TEXT NOT NULL,
  title TEXT NOT NULL,
  r2_key TEXT NOT NULL,                -- R2 버킷 안 원본 PDF 오브젝트 키
  price_krw INTEGER,                   -- NULL이면 아직 결제수단 미정 상태(판매 비활성)
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_materials_subject ON materials(subject_type, subject_id);

CREATE TABLE IF NOT EXISTS purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  material_id TEXT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
  purchased_at TEXT NOT NULL DEFAULT (datetime('now')),
  order_ref TEXT,                      -- PG사 결제 식별자 (결제 연동 전까지는 NULL/수동 입력)
  UNIQUE(user_id, material_id)
);
