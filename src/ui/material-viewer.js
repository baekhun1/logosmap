// 구매한 PDF 자료를 모달 안 iframe으로 띄운다. iframe이 /api/materials/:id/view를
// 직접 가리키므로 같은 오리진 쿠키(세션)가 자동으로 실려가고, 서버가 그때마다
// 워터마크를 입혀 응답한다 — 원본 파일의 직접 다운로드 링크는 어디에도 노출하지 않는다.
export function openMaterialViewer(materialId) {
  if (document.getElementById('materialViewerBackdrop')) return;

  const backdrop = document.createElement('div');
  backdrop.id = 'materialViewerBackdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:2100;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:20px;';
  backdrop.innerHTML = `
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;
      width:min(900px,96vw);height:min(90vh,1100px);display:flex;flex-direction:column;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border-bottom:1px solid var(--border)">
        <span style="font-size:11px;color:var(--muted)">개인 열람 전용 — 캡처·공유를 자제해주세요</span>
        <button id="materialViewerClose" style="font-size:12px;padding:4px 10px;border-radius:5px;border:1px solid var(--border);background:transparent;color:var(--muted);cursor:pointer;font-family:inherit">닫기 ✕</button>
      </div>
      <iframe src="/api/materials/${encodeURIComponent(materialId)}/view" style="flex:1;border:none;background:#fff"></iframe>
    </div>
  `;
  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();
  backdrop.querySelector('#materialViewerClose').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
}
