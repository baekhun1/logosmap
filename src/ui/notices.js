// 공지사항 — 버튼 클릭 시 /api/notices를 불러와 모달로 보여준다.
export function initNotices(button) {
  if (!button) return;
  button.addEventListener('click', openNoticesModal);
}

async function openNoticesModal() {
  if (document.getElementById('noticesBackdrop')) return;

  const backdrop = document.createElement('div');
  backdrop.id = 'noticesBackdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:20px;';
  backdrop.innerHTML = `
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;
      width:min(520px,94vw);max-height:80vh;display:flex;flex-direction:column;overflow:hidden">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--border)">
        <span style="font-weight:700;font-family:'Noto Serif KR',serif">📢 공지사항</span>
        <button id="noticesClose" style="font-size:12px;padding:4px 10px;border-radius:5px;border:1px solid var(--border);background:transparent;color:var(--muted);cursor:pointer;font-family:inherit">닫기 ✕</button>
      </div>
      <div id="noticesList" style="padding:12px 16px;overflow-y:auto">불러오는 중…</div>
    </div>
  `;
  document.body.appendChild(backdrop);
  const close = () => backdrop.remove();
  backdrop.querySelector('#noticesClose').addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });

  const listEl = backdrop.querySelector('#noticesList');
  try {
    const res = await fetch('/api/notices');
    const data = await res.json();
    renderNotices(listEl, data.notices || []);
  } catch (err) {
    listEl.textContent = '공지사항을 불러오지 못했습니다.';
  }
}

function renderNotices(listEl, notices) {
  if (!notices.length) {
    listEl.innerHTML = '<div style="color:var(--muted);font-size:12px;text-align:center;padding:20px 0">등록된 공지사항이 없습니다.</div>';
    return;
  }
  listEl.innerHTML = notices.map((n) => `
    <div style="padding:10px 0;border-bottom:1px solid var(--border)">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
        ${n.pinned ? '<span style="font-size:10px;color:var(--accent);border:1px solid var(--accent);border-radius:3px;padding:1px 5px">고정</span>' : ''}
        <span style="font-weight:600">${escapeHtml(n.title)}</span>
      </div>
      <div style="font-size:12px;color:#c8c2b6;line-height:1.6;white-space:pre-wrap">${escapeHtml(n.body)}</div>
      <div style="font-size:10px;color:var(--muted);margin-top:4px">${n.created_at}</div>
    </div>
  `).join('');
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
