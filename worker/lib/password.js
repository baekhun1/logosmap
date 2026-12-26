// 비밀번호 해싱 — 외부 라이브러리 없이 Workers 런타임에 내장된 Web Crypto(PBKDF2)만 사용한다.
// bcrypt/argon2 같은 전용 라이브러리가 아니라서 최선은 아니지만, Workers에서 바로 돌아가고
// 추가 의존성이 없다는 장점이 있다. 반복 횟수(ITERATIONS)는 필요하면 나중에 올리면 된다.
const ITERATIONS = 150000;
const HASH_BITS = 256;

function toBase64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
function fromBase64(b64) {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt);
  return { hash: toBase64(hash), salt: toBase64(salt) };
}

export async function verifyPassword(password, saltB64, hashB64) {
  const salt = fromBase64(saltB64);
  const hash = await pbkdf2(password, salt);
  const expected = fromBase64(hashB64);
  if (hash.byteLength !== expected.byteLength) return false;
  // 타이밍 공격을 줄이기 위해 길이가 같을 때 constant-time 비교
  let diff = 0;
  const a = new Uint8Array(hash);
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ expected[i];
  return diff === 0;
}

async function pbkdf2(password, salt) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']
  );
  return crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    HASH_BITS
  );
}
