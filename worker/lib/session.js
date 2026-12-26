// 세션 관리 — 불투명한 랜덤 토큰을 D1의 sessions 테이블에 저장하고,
// httpOnly+Secure 쿠키로 브라우저에 내려준다. JWT를 안 쓰는 이유: 토큰 하나당
// DB 조회가 들어가는 대신 즉시 무효화(로그아웃·탈퇴)가 쉬워진다 — 이 규모에선 그게 더 중요하다.
const SESSION_COOKIE = 'logosmap_session';
const SESSION_DAYS = 30;

export function generateToken() {
  return crypto.randomUUID() + crypto.randomUUID();
}

export async function createSession(db, userId) {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
  await db.prepare(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)'
  ).bind(token, userId, expiresAt).run();
  return { token, expiresAt };
}

export async function getUserFromRequest(request, db) {
  const token = parseCookie(request.headers.get('Cookie') || '')[SESSION_COOKIE];
  if (!token) return null;
  const row = await db.prepare(
    `SELECT users.id as id, users.email as email, sessions.expires_at as expires_at
     FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE sessions.token = ?`
  ).bind(token).first();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) return null;
  return { id: row.id, email: row.email };
}

export async function destroySession(request, db) {
  const token = parseCookie(request.headers.get('Cookie') || '')[SESSION_COOKIE];
  if (!token) return;
  await db.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
}

export function sessionCookieHeader(token, expiresAt) {
  const expires = new Date(expiresAt).toUTCString();
  return `${SESSION_COOKIE}=${token}; Path=/; Expires=${expires}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearSessionCookieHeader() {
  return `${SESSION_COOKIE}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax`;
}

function parseCookie(cookieHeader) {
  const out = {};
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  });
  return out;
}
