// Cloudflare Worker 진입점. /api/* 요청만 여기서 직접 처리하고,
// 나머지 전부(정적 프론트엔드 파일)는 env.ASSETS(= dist/)로 그대로 넘긴다.
import { handleAuth } from './routes/auth.js';
import { handleNotices } from './routes/notices.js';
import { handleMaterials } from './routes/materials.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    try {
      if (pathname.startsWith('/api/auth/')) {
        return await handleAuth(request, env, pathname);
      }
      if (pathname === '/api/notices') {
        return await handleNotices(request, env, pathname);
      }
      if (pathname.startsWith('/api/materials')) {
        return await handleMaterials(request, env, pathname, searchParams);
      }
    } catch (err) {
      console.error('API error:', err);
      return new Response(JSON.stringify({ error: '서버 오류가 발생했습니다.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      });
    }

    // /api/* 가 아닌 모든 요청 — 빌드된 정적 사이트 그대로 서빙
    return env.ASSETS.fetch(request);
  },
};
