// /api/materials — 지명·인물별 PDF 자료 목록 + 열람(구매자 전용, 워터마크 삽입 후 스트리밍).
//
// 열람 흐름: 로그인 + 구매내역 확인 → R2에서 원본 PDF를 가져와 pdf-lib로 페이지마다
// "구매자 이메일 + 열람일시" 워터마크를 찍은 뒤 전달한다. 원본 R2 URL은 절대 프론트엔드에
// 노출하지 않는다(이 Worker를 거치지 않고는 받을 방법이 없음). 다만 브라우저에 PDF가
// 한 번 렌더링되는 이상 "저장 자체"를 막을 수는 없다 — 워터마크는 유출 시 추적용 억제책이다.
import { PDFDocument, rgb, degrees } from 'pdf-lib';
import { getUserFromRequest } from '../lib/session.js';

const json = (data, init = {}) => new Response(JSON.stringify(data), {
  ...init,
  headers: { 'Content-Type': 'application/json; charset=utf-8', ...(init.headers || {}) },
});

export async function handleMaterials(request, env, pathname, searchParams) {
  const db = env.DB;

  if (pathname === '/api/materials' && request.method === 'GET') {
    const subjectType = searchParams.get('subject_type');
    const subjectId = searchParams.get('subject_id');
    if (!subjectType || !subjectId) {
      return json({ error: 'subject_type, subject_id가 필요합니다.' }, { status: 400 });
    }
    const user = await getUserFromRequest(request, db);
    const { results } = await db.prepare(
      'SELECT id, title, price_krw FROM materials WHERE subject_type = ? AND subject_id = ?'
    ).bind(subjectType, subjectId).all();

    let purchasedIds = new Set();
    if (user && results.length) {
      const placeholders = results.map(() => '?').join(',');
      const { results: owned } = await db.prepare(
        `SELECT material_id FROM purchases WHERE user_id = ? AND material_id IN (${placeholders})`
      ).bind(user.id, ...results.map((m) => m.id)).all();
      purchasedIds = new Set(owned.map((o) => o.material_id));
    }

    return json({
      materials: results.map((m) => ({
        id: m.id,
        title: m.title,
        priceKrw: m.price_krw,
        purchasable: m.price_krw != null, // 결제수단 연동 전까지는 전부 false
        purchased: purchasedIds.has(m.id),
      })),
    });
  }

  const viewMatch = pathname.match(/^\/api\/materials\/([^/]+)\/view$/);
  if (viewMatch && request.method === 'GET') {
    const materialId = viewMatch[1];
    const user = await getUserFromRequest(request, db);
    if (!user) return json({ error: '로그인이 필요합니다.' }, { status: 401 });

    const material = await db.prepare(
      'SELECT id, title, r2_key FROM materials WHERE id = ?'
    ).bind(materialId).first();
    if (!material) return json({ error: '자료를 찾을 수 없습니다.' }, { status: 404 });

    const owns = await db.prepare(
      'SELECT 1 FROM purchases WHERE user_id = ? AND material_id = ?'
    ).bind(user.id, materialId).first();
    if (!owns) return json({ error: '구매하지 않은 자료입니다.' }, { status: 403 });

    const object = await env.MATERIALS_BUCKET.get(material.r2_key);
    if (!object) return json({ error: '원본 파일을 찾을 수 없습니다.' }, { status: 404 });

    const originalBytes = await object.arrayBuffer();
    const watermarked = await addWatermark(originalBytes, user.email);

    return new Response(watermarked, {
      headers: {
        'Content-Type': 'application/pdf',
        // attachment가 아니라 inline — 브라우저가 "다운로드"가 아니라 "바로 보기"를 기본 동작으로 하게 함
        'Content-Disposition': `inline; filename="${encodeURIComponent(material.title)}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    });
  }

  return json({ error: 'Not found' }, { status: 404 });
}

async function addWatermark(pdfBytes, buyerEmail) {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();
  // 표준 폰트(Helvetica)는 한글을 인코딩하지 못해 그리는 순간 예외가 난다(테스트로 실제 확인함).
  // 한글 폰트를 통째로 번들링하지 않기 위해, 워터마크 문구 자체는 영문·숫자로만 구성한다.
  // (원본 PDF 안의 한글 본문은 그대로 보존된다 — 건드리는 건 이 추가 오버레이뿐이다.)
  const stamp = `${buyerEmail} - FOR PERSONAL VIEWING ONLY - ${new Date().toISOString().slice(0, 10)}`;

  for (const page of pages) {
    const { width, height } = page.getSize();
    // 페이지 대각선으로 옅게 반복 — 한 줄만 찍으면 잘라내기 쉬우므로 여러 줄 배치
    const rows = 4;
    for (let i = 0; i < rows; i++) {
      page.drawText(stamp, {
        x: width * 0.08,
        y: (height / rows) * i + height * 0.08,
        size: 11,
        color: rgb(0.6, 0.6, 0.6),
        opacity: 0.25,
        rotate: degrees(35),
      });
    }
  }
  return pdfDoc.save();
}
