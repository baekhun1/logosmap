// /api/notices — 공지사항 목록(공개) + 작성(관리자 전용, 공유 비밀키 방식).
// 본격적인 "관리자 역할" 시스템은 아직 없어서, 글쓰기는 환경변수 ADMIN_TOKEN과
// 요청 헤더 X-Admin-Token이 일치할 때만 허용한다 (`wrangler secret put ADMIN_TOKEN`으로 설정).
const json = (data, init = {}) => new Response(JSON.stringify(data), {
  ...init,
  headers: { 'Content-Type': 'application/json; charset=utf-8', ...(init.headers || {}) },
});

export async function handleNotices(request, env, pathname) {
  const db = env.DB;

  if (pathname === '/api/notices' && request.method === 'GET') {
    const { results } = await db.prepare(
      'SELECT id, title, body, pinned, created_at FROM notices ORDER BY pinned DESC, created_at DESC'
    ).all();
    return json({ notices: results });
  }

  if (pathname === '/api/notices' && request.method === 'POST') {
    const adminToken = request.headers.get('X-Admin-Token');
    if (!env.ADMIN_TOKEN || adminToken !== env.ADMIN_TOKEN) {
      return json({ error: '관리자만 작성할 수 있습니다.' }, { status: 403 });
    }
    const body = await request.json().catch(() => null);
    const title = body?.title?.trim();
    const text = body?.body?.trim();
    if (!title || !text) return json({ error: '제목과 내용을 입력해주세요.' }, { status: 400 });
    const pinned = body?.pinned ? 1 : 0;

    const result = await db.prepare(
      'INSERT INTO notices (title, body, pinned) VALUES (?, ?, ?)'
    ).bind(title, text, pinned).run();
    return json({ id: result.meta.last_row_id }, { status: 201 });
  }

  return json({ error: 'Not found' }, { status: 404 });
}
