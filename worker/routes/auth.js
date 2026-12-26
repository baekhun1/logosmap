// /api/auth/* — 회원가입 · 로그인 · 로그아웃 · 내 정보.
import { hashPassword, verifyPassword } from '../lib/password.js';
import { createSession, destroySession, getUserFromRequest, sessionCookieHeader, clearSessionCookieHeader } from '../lib/session.js';

const json = (data, init = {}) => new Response(JSON.stringify(data), {
  ...init,
  headers: { 'Content-Type': 'application/json; charset=utf-8', ...(init.headers || {}) },
});

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function handleAuth(request, env, pathname) {
  const db = env.DB;

  if (pathname === '/api/auth/signup' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const email = body?.email?.trim().toLowerCase();
    const password = body?.password;
    if (!isValidEmail(email)) return json({ error: '올바른 이메일을 입력해주세요.' }, { status: 400 });
    if (!password || password.length < 8) return json({ error: '비밀번호는 8자 이상이어야 합니다.' }, { status: 400 });

    const existing = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
    if (existing) return json({ error: '이미 가입된 이메일입니다.' }, { status: 409 });

    const { hash, salt } = await hashPassword(password);
    const id = crypto.randomUUID();
    await db.prepare(
      'INSERT INTO users (id, email, password_hash, password_salt) VALUES (?, ?, ?, ?)'
    ).bind(id, email, hash, salt).run();

    const { token, expiresAt } = await createSession(db, id);
    return json({ id, email }, { headers: { 'Set-Cookie': sessionCookieHeader(token, expiresAt) } });
  }

  if (pathname === '/api/auth/login' && request.method === 'POST') {
    const body = await request.json().catch(() => null);
    const email = body?.email?.trim().toLowerCase();
    const password = body?.password;
    if (!email || !password) return json({ error: '이메일과 비밀번호를 입력해주세요.' }, { status: 400 });

    const user = await db.prepare(
      'SELECT id, email, password_hash, password_salt FROM users WHERE email = ?'
    ).bind(email).first();
    // 이메일이 없을 때와 비밀번호가 틀렸을 때 같은 메시지를 줘서, 가입 여부를 추측 못 하게 한다.
    const genericError = () => json({ error: '이메일 또는 비밀번호가 올바르지 않습니다.' }, { status: 401 });
    if (!user) return genericError();
    const ok = await verifyPassword(password, user.password_salt, user.password_hash);
    if (!ok) return genericError();

    const { token, expiresAt } = await createSession(db, user.id);
    return json({ id: user.id, email: user.email }, { headers: { 'Set-Cookie': sessionCookieHeader(token, expiresAt) } });
  }

  if (pathname === '/api/auth/logout' && request.method === 'POST') {
    await destroySession(request, db);
    return json({ ok: true }, { headers: { 'Set-Cookie': clearSessionCookieHeader() } });
  }

  if (pathname === '/api/auth/me' && request.method === 'GET') {
    const user = await getUserFromRequest(request, db);
    if (!user) return json({ user: null }, { status: 200 });
    return json({ user });
  }

  return json({ error: 'Not found' }, { status: 404 });
}
