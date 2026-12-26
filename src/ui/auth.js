// 회원가입/로그인 — 헤더에 상태 위젯을 그리고, 모달로 가입/로그인 폼을 띄운다.
// 세션은 서버가 내려주는 httpOnly 쿠키로 관리되므로, 이 모듈은 /api/auth/me 응답을
// 메모리에 캐시해두고(getCurrentUser) 다른 모듈(materials-panel.js 등)이 동기적으로 읽게 해준다.
let currentUser = null;
const listeners = new Set();

export function getCurrentUser() {
  return currentUser;
}

export function onAuthChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function setUser(user) {
  currentUser = user;
  listeners.forEach((fn) => fn(user));
}

export async function initAuth(container) {
  if (!container) return;
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    setUser(data.user);
  } catch (err) {
    console.error('로그인 상태 확인 실패:', err);
  }
  render(container);
  onAuthChange(() => render(container));
}

function render(container) {
  if (currentUser) {
    container.innerHTML = `
      <span style="font-size:11px;color:var(--muted)">${escapeHtml(currentUser.email)}</span>
      <button id="authLogoutBtn" style="font-size:11px;padding:4px 9px;border-radius:5px;border:1px solid var(--border);
        background:var(--surface);color:var(--muted);cursor:pointer;font-family:inherit">로그아웃</button>
    `;
    container.querySelector('#authLogoutBtn').addEventListener('click', logout);
  } else {
    container.innerHTML = `
      <button id="authOpenBtn" style="font-size:11px;padding:4px 10px;border-radius:5px;border:1px solid var(--accent);
        background:var(--glow);color:var(--accent);cursor:pointer;font-family:inherit;font-weight:600">로그인 / 회원가입</button>
    `;
    container.querySelector('#authOpenBtn').addEventListener('click', () => openAuthModal());
  }
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
  setUser(null);
}

export function openAuthModal() {
  if (document.getElementById('authModalBackdrop')) return;

  const backdrop = document.createElement('div');
  backdrop.id = 'authModalBackdrop';
  backdrop.style.cssText = 'position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;';
  backdrop.innerHTML = `
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:20px;width:min(90vw,340px)">
      <div style="display:flex;gap:6px;margin-bottom:14px">
        <button class="auth-tab active" data-tab="login" style="flex:1;padding:7px;border-radius:6px;border:1px solid var(--border);background:var(--glow);color:var(--accent);cursor:pointer;font-family:inherit;font-weight:600">로그인</button>
        <button class="auth-tab" data-tab="signup" style="flex:1;padding:7px;border-radius:6px;border:1px solid var(--border);background:transparent;color:var(--muted);cursor:pointer;font-family:inherit;font-weight:600">회원가입</button>
      </div>
      <form id="authForm">
        <input type="email" name="email" placeholder="이메일" required autocomplete="email"
          style="width:100%;margin-bottom:8px;padding:8px 10px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-family:inherit">
        <input type="password" name="password" placeholder="비밀번호 (8자 이상)" required minlength="8" autocomplete="current-password"
          style="width:100%;margin-bottom:10px;padding:8px 10px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-family:inherit">
        <div id="authError" style="display:none;color:#e05c5c;font-size:11px;margin-bottom:8px"></div>
        <button type="submit" style="width:100%;padding:9px;border-radius:6px;border:none;background:var(--accent);color:#1a1810;font-weight:700;cursor:pointer;font-family:inherit">로그인</button>
      </form>
      <button id="authCloseBtn" style="width:100%;margin-top:10px;padding:6px;border-radius:6px;border:1px solid var(--border);background:transparent;color:var(--muted);cursor:pointer;font-family:inherit">닫기</button>
    </div>
  `;
  document.body.appendChild(backdrop);

  let mode = 'login';
  const form = backdrop.querySelector('#authForm');
  const errorBox = backdrop.querySelector('#authError');
  const submitBtn = form.querySelector('button[type="submit"]');
  const passwordInput = form.querySelector('input[name="password"]');

  backdrop.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      mode = tab.dataset.tab;
      backdrop.querySelectorAll('.auth-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.style.background = active ? 'var(--glow)' : 'transparent';
        t.style.color = active ? 'var(--accent)' : 'var(--muted)';
      });
      submitBtn.textContent = mode === 'login' ? '로그인' : '가입하기';
      passwordInput.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
      errorBox.style.display = 'none';
    });
  });

  backdrop.querySelector('#authCloseBtn').addEventListener('click', () => backdrop.remove());
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.style.display = 'none';
    const email = form.email.value.trim();
    const password = form.password.value;
    submitBtn.disabled = true;
    try {
      const res = await fetch(`/api/auth/${mode === 'login' ? 'login' : 'signup'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        errorBox.textContent = data.error || '오류가 발생했습니다.';
        errorBox.style.display = 'block';
        return;
      }
      setUser({ id: data.id, email: data.email });
      backdrop.remove();
    } catch (err) {
      errorBox.textContent = '네트워크 오류가 발생했습니다.';
      errorBox.style.display = 'block';
    } finally {
      submitBtn.disabled = false;
    }
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
