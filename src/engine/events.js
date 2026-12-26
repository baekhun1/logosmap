// 사건(events[]) 연대 정렬과 중복 통합. 원본 데이터는 바꾸지 않고 화면 표시용 복사본만 만든다.
import { parseRefRange } from './bible-refs.js';

// ── 연대 문자열에서 정렬 가능한 연도 추출 (BC는 음수, AD는 양수) ──
function parseYear(t) {
  if (!t) return null;
  const bc = t.match(/BC\s*(\d+)/);
  if (bc) return -parseInt(bc[1], 10);
  const ad = t.match(/AD\s*(\d+)/);
  if (ad) return parseInt(ad[1], 10);
  return null;
}

function eventYearCompare(a, b) {
  const ya = parseYear(a.time), yb = parseYear(b.time);
  if (ya !== null && yb !== null) return ya - yb;
  if (ya !== null) return -1;
  if (yb !== null) return 1;
  return 0;
}

// ── 같은 본문(책·장·절 범위 50% 이상 겹침) + 비슷한 연대(AD ±3년, BC ±30년)의 중복 사건을 하나로 통합 ──
// 인물 여정마다 같은 사건을 조금 다른 연도로 기록한 경우(예: AD 47 / 48 / 48년)도 한 건으로 합친다.
// 내용이 더 풍부한 쪽을 남기고 관련 인물은 합산한다.
function descSimilarity(a, b) {
  const grams = t => { const c = (t||'').replace(/[\s·,.'"‘’“”\-—()]/g,''); const g = new Set(); for (let i=0;i<c.length-1;i++) g.add(c.substr(i,2)); return g; };
  const A = grams(a), B = grams(b);
  if (!A.size || !B.size) return 0;
  let inter = 0; A.forEach(x => { if (B.has(x)) inter++; });
  return inter / (A.size + B.size - inter);
}
function sameEventLoose(x, y) {
  const rx = parseRefRange(x.ref), ry = parseRefRange(y.ref);
  const tx = (x.time||'').replace(/\s/g,'').replace(/년/g,''), ty = (y.time||'').replace(/\s/g,'').replace(/년/g,'');
  if (!rx || !ry) return !!x.ref && x.ref.replace(/\s/g,'') === (y.ref||'').replace(/\s/g,'') && tx === ty;
  if (rx.book !== ry.book) return false;
  const lo = Math.max(rx.a, ry.a), hi = Math.min(rx.z, ry.z);
  if (hi < lo) return false;
  // 절 범위끼리는 더 긴 쪽의 60% 이상 겹쳐야 같은 사건, 장 단위 표기가 섞이면 짧은 쪽 기준 50%
  const lenX = rx.z - rx.a + 1, lenY = ry.z - ry.a + 1;
  const base = (rx.whole || ry.whole) ? Math.min(lenX, lenY) : Math.max(lenX, lenY);
  // 장 단위 표기(예: 행 6-7장)는 범위가 넓어 서로 다른 사건도 겹치므로, 설명까지 비슷해야 같은 사건으로 본다.
  // (범위만 보면 '야곱에서 한 별' 예언이 '발람의 나귀' 사건에 흡수되어 화면에서 사라진다)
  if ((rx.whole || ry.whole) && descSimilarity(x.desc, y.desc) < 0.25) return false;
  const yx = parseYear(x.time), yy = parseYear(y.time);
  if (yx === null || yy === null) return (hi - lo + 1) / base >= ((rx.whole || ry.whole) ? 0.5 : 0.6) && tx === ty;
  const bc = (yx < 0 || yy < 0);
  const diff = Math.abs(yx - yy);
  if ((hi - lo + 1) / base >= ((rx.whole || ry.whole) ? 0.5 : 0.6)) return diff <= (bc ? 30 : 3);
  // 시작 절이 같고 등장인물이 2명 이상 같고 연대가 매우 가까우면 같은 사건으로 본다 (예: 안디옥 사건 갈 2:11-14 / 2:11-21)
  const px = (x.persons||'').split('·').map(t=>t.trim()).filter(Boolean);
  const py = new Set((y.persons||'').split('·').map(t=>t.trim()).filter(Boolean));
  const shared = px.filter(t => py.has(t)).length;
  if (rx.a === ry.a && shared >= 2 && diff <= (bc ? 10 : 2)) return true;
  // 본문이 일부 겹치고 연대가 가까우며 설명문이 거의 같은 경우(문자 2-gram 유사도 0.5 이상)도 같은 사건
  return diff <= (bc ? 30 : 3) && descSimilarity(x.desc, y.desc) >= 0.5;
}
function dedupeEvents(events) {
  const size = e => (e.desc||'').length + (e.bg||'').length + (e.sig||'').length;
  const out = [];
  events.forEach(e => {
    if (!e.ref) { out.push(e); return; }
    const idx = out.findIndex(o => o.ref && sameEventLoose(o, e));
    if (idx < 0) { out.push(e); return; }
    const cur = out[idx];
    const keep = size(e) > size(cur) ? e : cur;
    const other = keep === e ? cur : e;
    const ps = [...new Set(((keep.persons||'')+'·'+(other.persons||'')).split('·').map(x=>x.trim()).filter(Boolean))].join('·');
    out[idx] = Object.assign({}, keep, { persons: ps });
  });
  return out;
}

export { parseYear, eventYearCompare, dedupeEvents };
