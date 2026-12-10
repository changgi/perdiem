/*!
 * i18n.js — KO/EN bilingual overlay, zero network requests. (i18n.template v2.1 런타임)
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Language resolution: ?lang=ko|en → localStorage i18n-lang → timezone/language.
 */
(function () {
  'use strict';

  var DICT = {
"Perdiem — 이 여비, 맞는가": "Perdiem — does this expense add up?",
"정산 대장 넣기로 바로 가기": "Skip to the expense ledger",
"Perdiem 홈": "Perdiem home",
"출장 여비 정산": "Travel expenses",
"주요 섹션": "Main sections",
"대장": "Ledger",
"판정": "Verdict",
"출장별": "By trip",
"할 일": "To do",
"보고서": "Report",
"기준": "Rules",
"한 줄에 한 출장, 여덟 개의 신호": "One line, one trip, eight signals",
"이 여비,": "Does this expense ",
"맞는가": "expense add up?",
"출장 여비 정산 대장을 여덟 신호와 견줍니다. 명령번호와 목적, 출발과 귀임 시각, 운임, 숙박 상한, 일비와 식비의 시간 구간, 겹치는 출장, 정산 기한, 증빙 가운데 비어 있거나 어긋난 자리를 행 번호로 먼저 짚습니다. 반나절 다녀온 출장에 전액을 청구했는지, 당일 출장에 숙박비가 붙었는지, 6주 뒤에 낸 정산서가 있는지, 같은 날 두 출장이 겹쳤는지를 대장 위에서 확인합니다. 정산서를 내기 전에, 또는 분기 점검 전에 한 번 돌려 보세요. 대장은 저장되지도 전송되지도 않습니다.": "Perdiem compares a travel expense ledger against eight signals. It points, row by row, to what is blank or askew — order number and purpose, departure and return times, fare, lodging cap, the per diem band, overlapping trips, the settlement deadline, and receipts. On the ledger it shows whether a half day was claimed at the full rate, whether a day trip carries lodging, whether a claim was filed six weeks late, and whether two trips overlap on one day. Run it before filing a claim, or before the quarterly check. The ledger is neither stored nor sent.",
"바로 판정하기": "Try the sample",
"내 대장 넣기": "Check my own ledger",
"판정 기준": "How it judges",
"표본 출장": "sample trips",
"판정 신호": "signals",
"정산 기한(일)": "days to settle",
"전송": "sent",
"표본 출장 여비 정산 판정 요약": "Sample travel expense ledger, verdict summary",
"표본 · 한빛기록관 2026년 여비 정산 대장": "Sample · Hanbit Archives, 2026 expense ledger",
"12행 · 16열": "12 rows · 16 columns",
"지적 15건": "15 findings",
"청구 금액 — 기준 안 1,480,000원 · 초과 135,000원 · 미달 25,000원": "Claimed — 1,480,000 within basis, 135,000 above, 25,000 below",
"기준 안": "Within basis",
"초과": "Above",
"미달": "Below",
"성명": "Name",
"기록": "Record",
"정하늘": "Jung Ha-neul",
"5시간 · 전액 청구": "5 hours, full rate",
"일비·식비": "Per diem",
"이서윤": "Lee Seo-yun",
"1박인데 숙박비 없음": "a night, no lodging",
"숙박": "Lodging",
"김도현": "Kim Do-hyun",
"같은 날 두 출장": "two trips, one day",
"겹침": "Overlap",
"청구": "Claimed",
"1,646,000원": "KRW 1,646,000",
"기준 금액": "Basis",
"1,480,000원": "KRW 1,480,000",
"135,000원": "KRW 135,000",
"01 — 대장": "01 — Ledger",
"출장 하나에 한 줄이면 됩니다": "One line per trip is enough",
"머리글 한 줄과 출장 한 건당 한 줄입니다. 쉼표와 탭을 모두 받고, 엑셀에서 복사한 표를 붙여넣어도 됩니다. 출발·귀임은": "A header line, then one line per trip. Commas and tabs both work, and a table copied from Excel pastes straight in. Write departure and return",
"처럼 날짜와 시각을 함께 적고, 당일 출장은 시각이 있어야 일비·식비 구간을 셀 수 있습니다. 금액은 숫자로 적습니다. 아래 단가는 기관 규정의 별표로 바꾸어 쓰세요.": "with date and time together; a day trip needs the times to count the per diem band. Amounts are numbers. Replace the rates below with your institution's schedule.",
"출장·여비 정산 대장": "Travel expense ledger",
"일비 단가(원/일)": "Per diem (KRW/day)",
"식비 단가(원/일)": "Meals (KRW/day)",
"숙박 상한(원/박)": "Lodging cap (KRW/night)",
"기본값은 예시입니다. 기관 여비 규정의 별표 단가로 바꾸면 기준 금액과 초과액이 함께 다시 계산됩니다.": "The defaults are examples. Replace them with your institution's schedule and the basis and excess are recounted with them.",
"대장 파일 고르기": "Choose a ledger file",
"표본 — 어긋난 자리가 있는 대장": "Sample — a ledger with places askew",
"표본 — 기준에 맞춘 대장": "Sample — a ledger that matches the basis",
"판정하기": "Judge",
"비우기": "Clear",
"머리글 예 — 연번, 성명, 소속, 출장지, 목적, 명령번호, 출발일시, 귀임일시, 운임, 숙박비, 일비, 식비, 감액, 정산일, 증빙, 비고. 열 이름이 조금 달라도 알아보고, 없는 열은 건너뜁니다.": "Header example — no, traveller, unit, destination, purpose, order no, from, to, fare, lodging, per diem, meals, deduction, settled, proof, note. Similar column names are recognised; missing ones are skipped.",
"02 — 판정": "02 — Verdict",
"이 정산서를 그대로 결재해도 되는가": "Can this claim be approved as it stands?",
"여덟 신호는 각각 다른 질문을 합니다. 근거·기록은 명령번호와 목적과 출장지가 있는가, 기간·시간은 출발과 귀임이 순서대로 있고 시간을 셀 수 있는가, 운임은 실비가 적혔는가, 숙박은 1박 이상인데 빠지지 않았고 상한을 넘지 않았는가, 일비·식비는 시간 구간과 감액에 맞는가, 겹침·중복은 같은 날 두 출장이나 같은 명령이 있는가, 정산 기한은 귀임 뒤 30일 안에 냈는가, 증빙·서식은 영수증이 붙었는가입니다. 각 신호는 그 신호에 걸린 출장의 비율만큼 점수를 잃습니다.": "Each of the eight signals asks a different question. Authority and record: is there an order number, purpose and destination? Dates and hours: do departure and return run in order, with countable hours? Fare: is the actual cost recorded? Lodging: is a night or more covered, and within the cap? Per diem and meals: do they match the hours band and the deduction? Overlap: are there two trips on one day, or one order used twice? Settlement: was the claim filed within 30 days of return? Receipts: is the proof attached? Each signal loses points in proportion to the trips it catches.",
"대장 점수": "Ledger score",
"높음": "High",
"보통": "Medium",
"낮음": "Low",
"여덟 신호": "Eight signals",
"발견한 것": "What was found",
"심각도 필터": "Severity filter",
"전체": "All",
"03 — 출장별": "03 — By trip",
"어느 출장부터 다시 볼까": "Which trip to look at first",
"막대 하나가 출장 한 건이고, 길이는 그 행에 근거·기간·운임·숙박·일비·겹침·기한·증빙이 얼마나 붙었는지입니다. 점수가 낮은 행은 “결재 전에 다시 볼 정산서”입니다. 시간이 어긋난 출장과 숙박이 빠진 출장부터 채우면, 나머지는 증빙과 기한 정리로 메울 수 있습니다.": "One bar is one trip, and its length is how much of authority, dates, fare, lodging, per diem, overlap, deadline and receipts that row carries. A low row is a claim to look at again before approving. Filling the trips with wrong hours and the ones missing lodging first leaves the rest for receipts and deadlines.",
"행별 완성도": "Row completeness",
"90점 이상": "90 and above",
"75–90점": "75–90",
"75점 미만": "Below 75",
"출장": "Trips",
"초과 청구": "over-claimed",
"기한 초과": "late",
"증빙 없음": "no receipts",
"성명·출장지·금액·기한": "Name, destination, amount, deadline",
"문제 유형 필터": "Issue filter",
"근거": "Authority",
"기간": "Dates",
"운임": "Fare",
"기한": "Deadline",
"증빙": "Receipts",
"성명·출장지": "Name · destination",
"정산·증빙": "Settled · proof",
"04 — 할 일": "04 — To do",
"이번에 맞출 세 곳": "Three places to align now",
"점수를 가장 많이 잃은 신호부터 정합니다. 시간 구간과 청구액이 어긋난 출장은 시각을 확인해 다시 계산하고, 1박 이상인데 숙박비가 빠진 출장은 영수증을 받아 채우고, 같은 날 겹친 출장은 하나로 합치거나 명령을 나눕니다. 정산 기한이 지난 건은 사유를 붙이고, 증빙이 없는 건은 영수증을 받습니다. 고친 뒤 같은 대장을 다시 넣어 점수와 초과액이 어떻게 움직였는지 남기면, 다음 분기 점검에서 같은 자리를 다시 보지 않습니다.": "Start with the signal that lost the most. Recount a trip whose hours and claim disagree, get the lodging receipt for a night that was left out, and merge or split two trips that overlap on one day. Add the reason to a late claim and get the missing receipts. After fixing, run the same ledger again and note how the score and the excess moved, so the next quarterly check does not revisit the same places.",
"확인 목록": "Check list",
"05 — 보고서": "05 — Report",
"숫자에 조건을 붙여": "Put the conditions beside the numbers",
"얼마를 청구했고, 기준으로 얼마인지, 그 차이가 어디서 났는지를 함께 적습니다. 이 보고서는 담당자를 평가하지 않고, 결재 전에 다시 볼 자리와 다시 계산할 금액을 정리할 뿐입니다.": "How much was claimed, how much the basis allows, and where the difference came from. The report does not appraise the person on duty; it lists what to look at before approval and what to recount.",
"문장 복사": "Copy text",
"Markdown 저장": "Save Markdown",
"TXT 저장": "Save TXT",
"JSON 저장": "Save JSON",
"CSV 저장": "Save CSV",
"인쇄 · PDF": "Print · PDF",
"06 — 기준": "06 — Rules",
"무엇을 세고, 무엇은 세지 않는가": "What is counted, and what is not",
"여비를 기록으로 보는 이유": "Why travel expenses are a record",
"「공무원 여비 규정」은 여비를 운임·일비·숙박비·식비로 나누고, 당일 출장은 4시간 이상 8시간 미만이면 일비·식비의 1/2, 8시간 이상이면 전액을 지급하며, 숙박이 필요한 출장은 지역·등급별 별표의 상한 안에서 실비로 정산하도록 합니다. 여행 중 식사나 숙식을 제공받았으면 그만큼 감액하고, 귀임 뒤 정해진 기간 안에 정산서를 냅니다. 이 도구는 그 규칙 가운데 결과를 증명하는 여덟 자리를 대장의 열로 옮겼습니다.": "The Public Officials Travel Expenses Rules split expenses into fare, per diem, lodging and meals; a day trip of four hours or more but under eight pays half the per diem and meals, eight hours or more pays the full amount; a trip needing a night is settled at actual cost within the schedule's cap by region and grade. Meals or lodging provided on the way are deducted, and the claim is filed within the set period after returning. This tool carries eight of those fields — the ones that prove the result — into ledger columns.",
"금액을 어떻게 다시 세는가": "How the amounts are recounted",
"같은 날 출장은 출발·귀임 시각으로 시간을 재 4시간과 8시간에서 나눕니다. 1박 이상이면 밤 수와 낮 수로 일비·식비를 세고, 숙박은 밤 수 × 상한까지 인정합니다. 청구한 일비·식비가 기준과 다르면 과다(높음) 또는 미달(낮음)로 표시하고, 숙박이 상한을 넘으면 그 차액을 함께 적습니다. 단가와 상한은 화면에서 넣는 값이며 기본값은 예시입니다.": "A same-day trip is measured between departure and return and split at four and eight hours. A trip with a night or more counts per diem and meals by day, and lodging up to the cap per night. Where the claimed per diem and meals differ from the basis, the row is marked above (high) or below (low); where lodging passes the cap, the excess is shown. The rates and cap are the values entered on the page, and the defaults are examples.",
"겹침·기한·증빙": "Overlap, deadline, receipts",
"같은 사람의 출장 기간이 포개지면 두 행 모두 높음, 같은 사람이 같은 명령번호를 두 번 쓰면 보통입니다. 정산일이 없으면 보통, 귀임보다 이르면 높음, 귀임 뒤 30일을 넘으면 보통입니다. 증빙이 비면 보통, 일부만 붙었으면 낮음입니다. 이 도구는 대장의 글자와 수치만 세며, 영수증을 검증하거나 실제로 다녀왔는지 확인하지 않습니다.": "Two trips of the same person overlapping are both high; one person using the same order number twice is medium. No settlement date is medium, one before the return is high, and one more than 30 days after is medium. An empty receipt field is medium and a partial one is low. This tool counts the ledger's words and numbers; it does not verify receipts or confirm that a trip took place.",
"낮은 점수는 “이 정산서를 다시 보라”는 뜻입니다. 기관마다 단가와 숙박 상한, 정산 기한이 다르고 학회·교육 파견처럼 별도 규정이 있는 출장도 있습니다. 그때는 그 값을 바꾸거나 그 행을 빼고 기관의 기준으로 다시 보아야 합니다. 이 페이지는 감사나 인사 평가가 아닙니다.": "A low score means “look again at this claim”. Institutions differ in rates, lodging caps and settlement periods, and some trips — conferences, training postings — carry their own rules. Change those values or drop those rows and judge against your own basis. This page is not an audit or a staff appraisal.",
"출장 여비 정산 대장을 여덟 신호와 견주어, 근거·기간·운임·숙박·일비·겹침·기한·증빙의 빈 자리와 어긋난 금액을 행 번호로 짚는 정적 페이지입니다. 대장을 저장하거나 어디로 보내지 않습니다.": "A static page that compares a travel expense ledger against eight signals and points, row by row, to blanks and mismatched amounts in authority, dates, fare, lodging, per diem, overlap, deadline and receipts. It neither stores the ledger nor sends it anywhere.",
"바닥글 링크": "Footer links",
"GitHub 저장소": "GitHub repository",
"사용 안내": "Guide",
"MIT 라이선스": "MIT licence",
"만든 사람": "Made by",
"© 2026 송창기 · MIT License · 개인정보 처리 없음": "© 2026 Song Chang-gi · MIT License · no personal data",
"버전": "Version",
"· 외부 CDN 0 · 정적 페이지": "· zero external CDN · static page"
};
  var RULES = [];
  var TITLE_EN = "Perdiem — does this expense add up?";
  var META_EN = {"og:locale": "en_US", "og:title": "Perdiem — does this expense add up?", "og:description": "A full rate for a half day, lodging on a day trip, a claim filed six weeks later. A travel expense ledger's askew places, row by row. Never sent.", "twitter:title": "Perdiem — does this expense add up?", "twitter:description": "The hours and the claim do not agree. Judge a travel expense ledger on eight signals.", "og:image:alt": "Perdiem screen — eight signals on a travel expense ledger"};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
