// 팝업 안에 있는 ".popup-materials" 자리표시자에 해당 지명/인물의 PDF 자료 목록을 채워 넣는다.
// app.js(buildPopup/buildPopupAll)는 이 div를 `자료 불러오는 중…` 상태로만 그려두고,
// 실제 데이터는 팝업이 열릴 때(map.on('popupopen')) 이 모듈이 비동기로 가져와 채운다 —
// app.js 자체를 더 건드리지 않기 위한 의도적인 분리(mobile-popup-fixes.js와 같은 패턴).
import { map } from '../engine/app.js';
import { getCurrentUser } from './auth.js';
import { openMaterialViewer } from './material-viewer.js';

export function initMaterialsPanel() {
  map.on('popupopen', async (e) => {
    const el = e.popup.getElement();
    const holder = el && el.querySelector('.popup-materials');
    if (!holder) return;

    const subjectType = holder.dataset.subjectType;
    const subjectId = holder.dataset.subjectId;
    if (!subjectType || !subjectId) { holder.remove(); return; }

    try {
      const res = await fetch(`/api/materials?subject_type=${encodeURIComponent(subjectType)}&subject_id=${encodeURIComponent(subjectId)}`);
      const data = await res.json();
      renderMaterials(holder, data.materials || []);
    } catch (err) {
      console.error('자료 목록을 불러오지 못했습니다:', err);
      holder.remove();
    }
  });
}

function renderMaterials(holder, materials) {
  if (!materials.length) { holder.remove(); return; }

  const user = getCurrentUser();
  const rows = materials.map((m) => {
    if (m.purchased) {
      return `<button class="material-row material-row-view" data-material-id="${m.id}"
                style="width:100%;text-align:left;display:flex;justify-content:space-between;align-items:center;
                gap:8px;padding:7px 9px;margin-bottom:4px;border-radius:5px;border:1px solid rgba(74,158,221,0.4);
                background:rgba(74,158,221,0.1);color:#9fd0ff;cursor:pointer;font-family:inherit;
                font-size:calc(11px * var(--ui-zoom));">
                <span>📄 ${escapeHtml(m.title)}</span><span style="opacity:.8">보기 →</span>
              </button>`;
    }
    const priceLabel = m.purchasable ? `${m.priceKrw.toLocaleString('ko-KR')}원` : '준비 중';
    return `<div class="material-row" style="display:flex;justify-content:space-between;align-items:center;
              gap:8px;padding:7px 9px;margin-bottom:4px;border-radius:5px;border:1px solid var(--border);
              background:rgba(255,255,255,0.04);color:var(--muted);font-size:calc(11px * var(--ui-zoom));">
              <span>🔒 ${escapeHtml(m.title)}</span>
              <span style="flex:none;opacity:.8">${priceLabel}${m.purchasable ? ' · 결제 연동 준비 중' : ''}</span>
            </div>`;
  }).join('');

  holder.innerHTML = `
    <div class="popup-sec-title" style="margin-top:10px">📚 관련 자료</div>
    ${rows}
    ${user ? '' : '<div style="font-size:calc(10px * var(--ui-zoom));color:var(--muted);margin-top:2px">로그인하면 구매한 자료를 볼 수 있습니다.</div>'}
  `;

  holder.querySelectorAll('.material-row-view').forEach((btn) => {
    btn.addEventListener('click', () => openMaterialViewer(btn.dataset.materialId));
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
