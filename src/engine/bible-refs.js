// 성경 구절 표기(예: "창 14:14-16", "사도행전 9장") 해석과 본문·원어 링크 생성.

// ── 성경 본문 보기 / 원어(히브리어·헬라어) 보기 링크 ──
// 본문: YouVersion 한국어 성경, 원어: BibleHub 행간(Interlinear) — 구약은 히브리어, 신약은 헬라어
const BIBLE_TEXT_VERSION = 88; // YouVersion 한국어 성경 버전 ID (필요 시 변경)
const BOOK_TABLE = [
  // [한글 약어들, USFM, BibleHub 슬러그]
  [['창세기','창'],'GEN','genesis'],[['출애굽기','출'],'EXO','exodus'],[['레위기','레'],'LEV','leviticus'],
  [['민수기','민'],'NUM','numbers'],[['신명기','신'],'DEU','deuteronomy'],[['여호수아','수'],'JOS','joshua'],
  [['사사기','삿'],'JDG','judges'],[['룻기','룻'],'RUT','ruth'],[['사무엘상','삼상'],'1SA','1_samuel'],
  [['사무엘하','삼하'],'2SA','2_samuel'],[['열왕기상','왕상'],'1KI','1_kings'],[['열왕기하','왕하'],'2KI','2_kings'],
  [['역대상','대상'],'1CH','1_chronicles'],[['역대하','대하'],'2CH','2_chronicles'],[['에스라','스'],'EZR','ezra'],
  [['느헤미야서','느헤미야','느'],'NEH','nehemiah'],[['에스더서','에스더','에'],'EST','esther'],[['욥기','욥'],'JOB','job'],
  [['시편','시'],'PSA','psalms'],[['잠언','잠'],'PRO','proverbs'],[['전도서','전'],'ECC','ecclesiastes'],
  [['아가','아'],'SNG','songs'],[['이사야','사'],'ISA','isaiah'],[['예레미야','렘'],'JER','jeremiah'],
  [['예레미야애가','애'],'LAM','lamentations'],[['에스겔','겔'],'EZK','ezekiel'],[['다니엘','단'],'DAN','daniel'],
  [['호세아','호'],'HOS','hosea'],[['요엘','욜'],'JOL','joel'],[['아모스','암'],'AMO','amos'],
  [['오바댜','옵'],'OBA','obadiah'],[['요나서','요나','욘'],'JON','jonah'],[['미가','미'],'MIC','micah'],
  [['나훔','나'],'NAM','nahum'],[['하박국','합'],'HAB','habakkuk'],[['스바냐','습'],'ZEP','zephaniah'],
  [['학개','학'],'HAG','haggai'],[['스가랴','슥'],'ZEC','zechariah'],[['말라기서','말라기','말'],'MAL','malachi'],
  [['마태복음','마'],'MAT','matthew'],[['마가복음','막'],'MRK','mark'],[['누가복음','눅'],'LUK','luke'],
  [['요한복음','요'],'JHN','john'],[['사도행전','행'],'ACT','acts'],[['로마서','롬'],'ROM','romans'],
  [['고린도전서','고전'],'1CO','1_corinthians'],[['고린도후서','고후'],'2CO','2_corinthians'],[['갈라디아서','갈'],'GAL','galatians'],
  [['에베소서','엡'],'EPH','ephesians'],[['빌립보서','빌'],'PHP','philippians'],[['골로새서','골'],'COL','colossians'],
  [['데살로니가전서','살전'],'1TH','1_thessalonians'],[['데살로니가후서','살후'],'2TH','2_thessalonians'],
  [['디모데전서','딤전'],'1TI','1_timothy'],[['디모데후서','딤후'],'2TI','2_timothy'],[['디도서','딛'],'TIT','titus'],
  [['빌레몬서','몬'],'PHM','philemon'],[['히브리서','히'],'HEB','hebrews'],[['야고보서','약'],'JAS','james'],
  [['베드로전서','벧전'],'1PE','1_peter'],[['베드로후서','벧후'],'2PE','2_peter'],[['요한일서','요일'],'1JN','1_john'],
  [['요한이서','요이'],'2JN','2_john'],[['요한삼서','요삼'],'3JN','3_john'],[['유다서','유'],'JUD','jude'],
  [['요한계시록','계'],'REV','revelation']
];
const BOOK_LOOKUP = (function(){
  const list = [];
  BOOK_TABLE.forEach(b => b[0].forEach(k => list.push({k:k, usfm:b[1], hub:b[2]})));
  list.sort((a,b)=>b.k.length-a.k.length);
  return list;
})();
function parseRefStart(ref) {
  if (/^\s*\(/.test(ref||'')) return null; // 교회사·전승 표기는 성경 본문이 아님
  const r = (ref||'').trim();
  for (const b of BOOK_LOOKUP) {
    if (r.startsWith(b.k)) {
      const m = r.slice(b.k.length).match(/^\s*(\d+)(?:\s*[:：]\s*(\d+))?/);
      if (m) return {usfm:b.usfm, hub:b.hub, ch:+m[1], v:m[2]?+m[2]:1};
      if (b.k.length >= 3) return {usfm:b.usfm, hub:b.hub, ch:1, v:1}; // 책 전체를 가리키는 표기(예: 에스더서)
    }
  }
  return null;
}
function refLinksHTML(ref) {
  const x = parseRefStart(ref);
  if (!x) return '';
  const text = 'https://www.bible.com/bible/'+BIBLE_TEXT_VERSION+'/'+x.usfm+'.'+x.ch+'.'+x.v;
  const orig = 'https://biblehub.com/interlinear/'+x.hub+'/'+x.ch+'-'+x.v+'.htm';
  const st = 'flex:1;text-align:center;padding:5px 8px;border-radius:5px;font-size:calc(10px * var(--ui-zoom));font-weight:700;text-decoration:none;';
  return '<div class="ref-links" style="display:flex;gap:6px;margin-top:5px">'
    +'<a href="'+text+'" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="'+st+'background:rgba(74,158,221,.14);border:1px solid rgba(74,158,221,.45);color:#7fb8ec">📖 본문 보기</a>'
    +'<a href="'+orig+'" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="'+st+'background:rgba(200,168,74,.14);border:1px solid rgba(200,168,74,.45);color:#d8bc6a">🔤 원어 보기</a>'
    +'</div>';
}

// 구절 범위를 비교 가능한 숫자(장*1000+절)로 변환 — 중복 사건 판정(events.js)에 쓴다.
function parseRefRange(ref) {
  if (!ref || /^\s*\(/.test(ref)) return null;
  const seg = ref.split(';')[0].trim();
  for (const b of BOOK_LOOKUP) {
    if (!seg.startsWith(b.k)) continue;
    const rest = seg.slice(b.k.length);
    const m = rest.match(/^\s*(\d+)(?:\s*[:：]\s*(\d+))?(?:\s*[-–~]\s*(?:(\d+)\s*[:：]\s*)?(\d+))?/);
    if (!m) return {book:b.usfm, a:1001, z:1999, whole:true};
    const c1 = +m[1];
    if (m[2]) { // 장:절 형식
      const v1 = +m[2];
      if (m[4]) { const c2 = m[3] ? +m[3] : c1; return {book:b.usfm, a:c1*1000+v1, z:c2*1000+(+m[4])}; }
      return {book:b.usfm, a:c1*1000+v1, z:c1*1000+v1};
    }
    if (m[4]) return {book:b.usfm, a:c1*1000+1, z:(+m[4])*1000+999, whole:true}; // 장 범위 (예: 4-5장)
    return {book:b.usfm, a:c1*1000+1, z:c1*1000+999, whole:true};  // 한 장 전체
  }
  return null;
}

export { refLinksHTML, parseRefStart, parseRefRange };
