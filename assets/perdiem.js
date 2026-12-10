/*!
 * perdiem.js — 출장 여비 정산 대장의 셈.
 * 화면(app.js)은 이 파일의 analyze·toCsv·AXES 만 쓴다. 서버·외부 요청 없음.
 *
 * 근거는 다음이다.
 *  · 「공무원 여비 규정」은 여비를 운임·일비·숙박비·식비로 나누고, 당일 출장은
 *    4시간 이상 8시간 미만이면 일비·식비의 1/2, 8시간 이상이면 전액을 지급하며,
 *    숙박이 필요한 출장은 숙박비 상한(지역·등급별 별표) 안에서 실비로 정산한다.
 *    여행 중 식사나 숙식을 제공받았으면 그만큼을 감액하고, 귀임 뒤 정해진 기간 안에
 *    정산서를 내도록 한다.
 *  · 이 도구는 그 규칙 가운데 '증명할 수 있는 자리'를 대장의 열로 옮겼다. 단가는
 *    기관마다 다르므로 화면에서 직접 넣고, 기본값은 예시임을 밝힌다. 계산은 당일
 *    출장의 시간 구간과 숙박 출장의 일수만 보는 단순 모형이며, 학회·교육 파견처럼
 *    별도 규정이 있는 출장을 대체하지 않는다.
 *  · 이 도구는 대장의 글자와 수치만 센다. 영수증을 검증하거나 실제로 다녀왔는지
 *    확인하지 않으며, 담당자를 평가하지 않는다. 낮은 점수는 "이 정산서를 다시 보라"는
 *    뜻이다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-10";

/* 단가 기본값 — 기관 규정의 별표로 바꾸어 쓴다. 화면에서 직접 고칠 수 있다. */
export const RATES = { daily: 25000, meal: 25000, stay: 100000, settleDays: 30 };

export const AXES = [
  { key: "order", ko: "근거·기록", en: "Authority & record", max: 12 },
  { key: "period", ko: "기간·시간", en: "Dates & hours", max: 14 },
  { key: "fare", ko: "운임", en: "Travel fare", max: 12 },
  { key: "stay", ko: "숙박", en: "Lodging", max: 12 },
  { key: "pay", ko: "일비·식비", en: "Per diem & meals", max: 16 },
  { key: "overlap", ko: "겹침·중복", en: "Overlap & duplicates", max: 12 },
  { key: "settle", ko: "정산 기한", en: "Settlement deadline", max: 10 },
  { key: "proof", ko: "증빙·서식", en: "Receipts & form", max: 12 },
];

const COLS = {
  no: ["연번", "번호", "순번", "no", "seq", "number"],
  name: ["성명", "출장자", "이름", "담당자", "name", "traveller", "traveler", "staff"],
  unit: ["소속", "부서", "과", "unit", "dept", "department", "team"],
  dest: ["출장지", "방문지", "장소", "destination", "place", "where"],
  purpose: ["목적", "사유", "출장목적", "purpose", "reason"],
  order: ["명령번호", "출장명령", "명령", "근거", "order", "order no", "authority", "mission"],
  from: ["출발일시", "출발", "시작", "from", "start", "departure"],
  to: ["귀임일시", "귀임", "종료", "to", "end", "return"],
  fare: ["운임", "교통비", "fare", "transport", "travel cost"],
  stay: ["숙박비", "숙박", "lodging", "hotel", "accommodation"],
  daily: ["일비", "daily", "per diem", "perdiem"],
  meal: ["식비", "식대", "meal", "meals"],
  cut: ["감액", "감액액", "공제", "cut", "deduction"],
  settled: ["정산일", "정산", "settled", "settlement date"],
  proof: ["증빙", "영수증", "증빙서류", "proof", "receipt", "receipts"],
  note: ["비고", "메모", "note", "remark"],
};

const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const low = (s) => norm(s).toLowerCase();
const hkey = (s) => low(s).replace(/[\s·・.\-_/()[\]{}%]/g, "");

const NONE = /^(없음|없|무|미기재|미정|미해당|해당\s*없음|해당없음|비해당|알\s*수\s*없음|빈칸|-|—|no|none|n\/a|na|not set|not applicable|unknown)$/i;

function splitLines(text) {
  return String(text || "").replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim() !== "");
}

function detectDelim(line) {
  const tabs = (line.match(/\t/g) || []).length;
  const commas = (line.match(/,/g) || []).length;
  return tabs > commas ? "\t" : ",";
}

export function parseCsvLine(line, delim) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((v) => v.trim());
}

function mapHeader(header) {
  const keys = header.map(hkey);
  const map = {};
  const used = new Set();
  for (const [field, aliases] of Object.entries(COLS)) {
    const idx = keys.findIndex((h, i) => !used.has(i) && aliases.some((a) => hkey(a) === h));
    if (idx >= 0) { map[field] = idx; used.add(idx); }
  }
  return map;
}

export function parseTable(text) {
  const lines = splitLines(text);
  if (!lines.length) return { ok: false, error: "empty" };
  const delim = detectDelim(lines[0]);
  const header = parseCsvLine(lines[0], delim);
  const map = mapHeader(header);
  if (map.name === undefined && map.fare === undefined && map.from === undefined) return { ok: false, error: "header" };
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delim);
    if (cells.every((c) => c === "")) continue;
    const pick = (k) => (map[k] === undefined ? "" : norm(cells[map[k]]));
    rows.push({
      i: rows.length + 1,
      line: i + 1,
      noRaw: pick("no"),
      nameRaw: pick("name"),
      unitRaw: pick("unit"),
      destRaw: pick("dest"),
      purposeRaw: pick("purpose"),
      orderRaw: pick("order"),
      fromRaw: pick("from"),
      toRaw: pick("to"),
      fareRaw: pick("fare"),
      stayRaw: pick("stay"),
      dailyRaw: pick("daily"),
      mealRaw: pick("meal"),
      cutRaw: pick("cut"),
      settledRaw: pick("settled"),
      proofRaw: pick("proof"),
      noteRaw: pick("note"),
    });
  }
  if (!rows.length) return { ok: false, error: "empty" };
  return { ok: true, header, map, rows, delim };
}

/* ── 값 해석 ─────────────────────────────────────────── */
export function hasText(raw) {
  const s = norm(raw);
  return !!s && !NONE.test(low(s));
}

export function parseMoney(raw) {
  const s = norm(raw).replace(/[₩원,\s]/g, "");
  if (!s || NONE.test(low(norm(raw)))) return null;
  const m = s.match(/-?\d+(?:\.\d+)?/);
  if (!m) return null;
  const v = Number(m[0]);
  return Number.isFinite(v) ? v : null;
}

export function parseDate(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return { kind: "none", text: "" };
  let m = s.match(/(\d{4})[-./년]\s*(\d{1,2})[-./월]\s*(\d{1,2})/);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return { kind: "date", text: s, y, m: mo, d };
  }
  m = s.match(/(\d{4})[-./년]\s*(\d{1,2})/);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]);
    if (mo >= 1 && mo <= 12) return { kind: "month", text: s, y, m: mo, d: null };
  }
  return { kind: "unknown", text: s };
}

/* 날짜 + 시각(있으면). 2026-11-03 09:00 · 2026.11.3 9시 · 11/3 09:00 */
export function parseDateTime(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return { kind: "none", text: "", hasTime: false };
  const md = s.match(/(\d{4})[-./년]\s*(\d{1,2})[-./월]\s*(\d{1,2})/);
  if (!md) {
    const short = s.match(/(\d{1,2})[-./월]\s*(\d{1,2})\s*(?:일)?/);
    if (short) {
      const mo = Number(short[1]), d = Number(short[2]);
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
        const t = readTime(s);
        return { kind: "date", text: s, y: RULE_Y, m: mo, d, hh: t.hh, mm: t.mm, hasTime: t.hasTime };
      }
    }
    return { kind: "unknown", text: s, hasTime: false };
  }
  const y = Number(md[1]), mo = Number(md[2]), d = Number(md[3]);
  if (!(mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return { kind: "unknown", text: s, hasTime: false };
  const t = readTime(s);
  return { kind: "date", text: s, y, m: mo, d, hh: t.hh, mm: t.mm, hasTime: t.hasTime };
}

function readTime(s) {
  const tail = s.replace(/(\d{4})[-./년]\s*(\d{1,2})[-./월]\s*(\d{1,2})\s*(?:일)?/, " ");
  let m = tail.match(/(\d{1,2})\s*(?::|시)\s*(\d{1,2})?/);
  if (!m) m = tail.match(/(?:^|\s)(\d{1,2})\s*시/);
  if (!m) return { hh: 0, mm: 0, hasTime: false };
  const hh = Number(m[1]);
  const mm = m[2] ? Number(m[2]) : 0;
  if (hh > 23 || mm > 59) return { hh: 0, mm: 0, hasTime: false };
  return { hh, mm, hasTime: true };
}

export function tsOf(d) {
  if (!d || d.kind !== "date") return null;
  return Date.UTC(d.y, d.m - 1, d.d, d.hh || 0, d.mm || 0);
}

export function dateKey(d) {
  if (!d || d.kind !== "date") return "";
  return `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
}

export function dayDiff(a, b) {
  if (!a || !b || a.kind !== "date" || b.kind !== "date") return null;
  const x = Date.UTC(a.y, a.m - 1, a.d);
  const y = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((x - y) / 86400000);
}

const RULE_Y = 2026;
const RULE_M = 12;
const RULE_D = 10;

export function daysSinceRule(d) {
  if (!d || d.kind !== "date") return null;
  return Math.round((Date.UTC(RULE_Y, RULE_M - 1, RULE_D) - Date.UTC(d.y, d.m - 1, d.d)) / 86400000);
}

export function parseProof(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return "none";
  if (/(일부|부분|미비|누락|partial|incomplete)/i.test(s)) return "partial";
  if (/(없|미첨|미제출|no receipt|missing|none)/i.test(s)) return "none";
  if (/(있|첨부|영수증|제출|완비|yes|attached|receipt|complete)/i.test(s)) return "yes";
  return "unknown";
}

/* ── 여비 계산 ───────────────────────────────────────── */
export function tierOf(hours) {
  if (hours == null || Number.isNaN(hours)) return null;
  if (hours < 4) return 0;
  if (hours < 8) return 0.5;
  return 1;
}

export function expectedOf(row, rates = RATES) {
  const from = parseDateTime(row.fromRaw);
  const to = parseDateTime(row.toRaw);
  if (from.kind !== "date" || to.kind !== "date") return { ok: false, reason: "time" };
  const a = tsOf(from);
  const b = tsOf(to);
  if (dateKey(from) === dateKey(to) && (!from.hasTime || !to.hasTime)) return { ok: false, reason: "hours" };
  if (b <= a) return { ok: false, reason: "reverse" };
  const hours = (b - a) / 3600000;
  const nights = Math.max(0, dayDiff(to, from));
  const days = nights + 1;
  let daily;
  let meal;
  let stay;
  let tier = null;
  if (nights >= 1) {
    daily = Math.round(days * rates.daily);
    meal = Math.round(days * rates.meal);
    stay = Math.round(nights * rates.stay);
  } else {
    if (!from.hasTime || !to.hasTime) return { ok: false, reason: "hours", hours };
    tier = tierOf(hours);
    daily = Math.round(tier * rates.daily);
    meal = Math.round(tier * rates.meal);
    stay = 0;
  }
  return { ok: true, hours, nights, days, tier, daily, meal, stay };
}

const round1 = (v) => Math.round(v * 10) / 10;

export function gradeOf(score) {
  if (score >= 95) return "A+";
  if (score >= 85) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "D";
}

export function bandOf(score) {
  if (score >= 90) return "ready";
  if (score >= 70) return "partial";
  return "poor";
}

export function classifyRow(row, rates = RATES, ctx = {}) {
  const from = parseDateTime(row.fromRaw);
  const to = parseDateTime(row.toRaw);
  const fare = parseMoney(row.fareRaw);
  const stayClaim = parseMoney(row.stayRaw);
  const dailyClaim = parseMoney(row.dailyRaw);
  const mealClaim = parseMoney(row.mealRaw);
  const cut = parseMoney(row.cutRaw);
  const settled = parseDate(row.settledRaw);
  const proof = parseProof(row.proofRaw);
  const exp = expectedOf(row, rates);
  const claim = (fare || 0) + (stayClaim || 0) + (dailyClaim || 0) + (mealClaim || 0);
  const stayAllowed = exp.ok ? Math.min(stayClaim || 0, exp.stay) : 0;
  const expectedTotal = exp.ok ? (fare || 0) + stayAllowed + exp.daily + exp.meal - (cut || 0) : null;
  const settleDays = settled.kind === "date" && to.kind === "date" ? dayDiff(settled, to) : null;
  return {
    from, to, fare, stayClaim, dailyClaim, mealClaim, cut, settled, proof, exp,
    claim, expectedTotal, settleDays,
    hasName: hasText(row.nameRaw),
    hasUnit: hasText(row.unitRaw),
    hasDest: hasText(row.destRaw),
    hasPurpose: hasText(row.purposeRaw),
    hasOrder: hasText(row.orderRaw),
    nights: exp.ok ? exp.nights : null,
    days: exp.ok ? exp.days : null,
    nameKey: low(row.nameRaw).replace(/[\s·.\-_]/g, ""),
    orderKey: norm(row.orderRaw).toUpperCase(),
  };
}

export function analyze(text, rates = RATES) {
  const table = parseTable(text);
  if (!table.ok) return { ok: false, error: table.error };
  const rows = table.rows;
  const r = { ...RATES, ...(rates || {}) };
  const cls = new Map(rows.map((row) => [row.i, classifyRow(row, r)]));

  const orderCount = new Map();
  for (const row of rows) {
    const c = cls.get(row.i);
    if (c.hasOrder && c.nameKey) {
      const k = `${c.nameKey}|${c.orderKey}`;
      orderCount.set(k, (orderCount.get(k) || 0) + 1);
    }
  }

  const findings = [];
  const add = (code, severity, row, data = {}) => {
    let f = findings.find((x) => x.code === code);
    if (!f) {
      f = { code, severity, rows: [], data: {} };
      findings.push(f);
    }
    if (row != null && !f.rows.includes(row)) f.rows.push(row);
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v)) f.data[k] = [...new Set([...(f.data[k] || []), ...v])];
      else if (typeof v === "number") f.data[k] = Math.max(v, f.data[k] || 0);
      else if (f.data[k] === undefined) f.data[k] = v;
    }
    const rank = { high: 3, med: 2, low: 1 };
    if (rank[severity] > rank[f.severity]) f.severity = severity;
  };

  const flags = Object.fromEntries(AXES.map((a) => [a.key, new Set()]));
  const flag = (axis, row) => flags[axis].add(row);

  for (const row of rows) {
    const c = cls.get(row.i);
    const sample = row.nameRaw || row.noRaw || `#${row.i}`;

    /* 1 — 근거·기록 */
    if (!c.hasName) { flag("order", row.i); add("name_missing", "high", row.i, { sample }); }
    if (!c.hasOrder) { flag("order", row.i); add("order_missing", "high", row.i, { sample }); }
    if (!c.hasPurpose) { flag("order", row.i); add("purpose_missing", "med", row.i, { sample }); }
    if (!c.hasDest) { flag("order", row.i); add("dest_missing", "med", row.i, { sample }); }
    if (!c.hasUnit) { flag("order", row.i); add("unit_missing", "low", row.i, { sample }); }

    /* 2 — 기간·시간 */
    if (c.from.kind !== "date" || c.to.kind !== "date") {
      flag("period", row.i);
      add("time_missing", "high", row.i, { sample });
    } else if (c.exp.ok === false && c.exp.reason === "hours") {
      flag("period", row.i);
      add("time_rough", "low", row.i, { sample });
    } else if (c.exp.ok === false && c.exp.reason === "reverse") {
      flag("period", row.i);
      add("time_reverse", "high", row.i, { sample: `${row.fromRaw} → ${row.toRaw}` });
    }

    /* 3 — 운임 */
    if (c.fare === null) { flag("fare", row.i); add("fare_missing", "high", row.i, { sample }); }
    else if (c.fare < 0) { flag("fare", row.i); add("fare_odd", "high", row.i, { sample: row.fareRaw }); }
    else if (c.fare === 0) { flag("fare", row.i); add("fare_zero", "low", row.i, { sample }); }
    if (c.proof === "none") { flag("proof", row.i); add("proof_missing", "med", row.i, { sample }); }
    else if (c.proof === "partial") { flag("proof", row.i); add("proof_partial", "low", row.i, { sample }); }

    /* 4 — 숙박 */
    if (c.nights !== null && c.nights >= 1) {
      if (!c.stayClaim) { flag("stay", row.i); add("stay_missing", "high", row.i, { sample, nights: c.nights }); }
      else if (c.stayClaim > c.nights * r.stay) {
        flag("stay", row.i);
        add("stay_cap", "med", row.i, { sample, cap: c.nights * r.stay, over: c.stayClaim - c.nights * r.stay });
      }
    } else if (c.nights === 0 && c.stayClaim) {
      flag("stay", row.i); add("stay_not_needed", "med", row.i, { sample });
    }

    /* 5 — 일비·식비 */
    if (c.exp.ok) {
      const claimPay = (c.dailyClaim || 0) + (c.mealClaim || 0);
      const want = c.exp.daily + c.exp.meal - (c.cut || 0);
      if (c.cut !== null && c.cut > c.exp.daily + c.exp.meal + c.exp.stay) {
        flag("pay", row.i); add("cut_odd", "med", row.i, { sample });
      }
      const diff = claimPay - want;
      if (diff > 0) { flag("pay", row.i); add("pay_over", "high", row.i, { sample, diff }); }
      else if (diff < 0) { flag("pay", row.i); add("pay_under", "low", row.i, { sample, diff: -diff }); }
    }

    /* 6 — 겹침·중복 */
    if (c.hasOrder && c.nameKey && (orderCount.get(`${c.nameKey}|${c.orderKey}`) || 0) > 1) {
      flag("overlap", row.i); add("dup_order", "med", row.i, { sample: row.orderRaw });
    }

    /* 7 — 정산 기한 */
    if (c.settled.kind === "none") { flag("settle", row.i); add("settle_missing", "med", row.i, { sample }); }
    else if (c.settled.kind === "unknown") { flag("settle", row.i); add("settle_odd", "med", row.i, { sample: row.settledRaw }); }
    else if (c.settleDays !== null && c.settleDays < 0) { flag("settle", row.i); add("settle_before", "high", row.i, { sample: row.settledRaw }); }
    else if (c.settleDays !== null && c.settleDays > r.settleDays) {
      flag("settle", row.i); add("settle_late", "med", row.i, { sample, days: c.settleDays });
    }
  }

  /* 겹치는 출장 — 같은 사람의 기간이 포개지면 두 행 모두 */
  const byName = new Map();
  for (const row of rows) {
    const c = cls.get(row.i);
    if (!c.nameKey || c.from.kind !== "date" || c.to.kind !== "date") continue;
    if (!byName.has(c.nameKey)) byName.set(c.nameKey, []);
    byName.get(c.nameKey).push({ row, c });
  }
  for (const list of byName.values()) {
    for (let a = 0; a < list.length; a++) {
      for (let b = a + 1; b < list.length; b++) {
        const x = list[a], y = list[b];
        const xs = tsOf(x.c.from), xe = tsOf(x.c.to), ys = tsOf(y.c.from), ye = tsOf(y.c.to);
        if (xs == null || xe == null || ys == null || ye == null) continue;
        if (xs < ye && ys < xe) {
          flag("overlap", x.row.i); flag("overlap", y.row.i);
          add("period_overlap", "high", x.row.i, { other: y.row.i });
          add("period_overlap", "high", y.row.i, { other: x.row.i });
        }
      }
    }
  }

  const axes = {};
  for (const a of AXES) {
    const share = rows.length > 0 ? flags[a.key].size / rows.length : 0;
    axes[a.key] = round1(a.max * (1 - Math.min(1, share)));
  }
  const score = round1(AXES.reduce((s, a) => s + axes[a.key], 0));

  /* 행별 완성도 */
  const rowScore = [];
  for (const row of rows) {
    const c = cls.get(row.i);
    let lost = 0;
    if (!c.hasName) lost += 5;
    if (!c.hasOrder) lost += 6;
    if (!c.hasPurpose) lost += 3;
    if (!c.hasDest) lost += 3;
    if (!c.hasUnit) lost += 2;
    if (c.from.kind !== "date" || c.to.kind !== "date") lost += 9;
    else if (c.exp.ok === false && c.exp.reason === "reverse") lost += 9;
    else if (c.nights === 0 && (!c.from.hasTime || !c.to.hasTime)) lost += 3;
    if (c.fare === null) lost += 7;
    else if (c.fare < 0) lost += 7;
    else if (c.fare === 0) lost += 2;
    if (c.proof === "none") lost += 4;
    else if (c.proof === "partial") lost += 2;
    if (c.nights !== null && c.nights >= 1 && !c.stayClaim) lost += 6;
    else if (c.nights !== null && c.nights >= 1 && c.stayClaim > c.nights * r.stay) lost += 4;
    else if (c.nights === 0 && c.stayClaim) lost += 4;
    if (c.exp.ok) {
      const diff = (c.dailyClaim || 0) + (c.mealClaim || 0) - (c.exp.daily + c.exp.meal - (c.cut || 0));
      if (diff > 0) lost += 8;
      else if (diff < 0) lost += 3;
    }
    if (c.hasOrder && c.nameKey && (orderCount.get(`${c.nameKey}|${c.orderKey}`) || 0) > 1) lost += 4;
    if (c.settled.kind === "none") lost += 4;
    else if (c.settleDays !== null && c.settleDays < 0) lost += 6;
    else if (c.settleDays !== null && c.settleDays > r.settleDays) lost += 4;
    const overlap = findings.some((f) => f.code === "period_overlap" && f.rows.includes(row.i));
    if (overlap) lost += 6;
    rowScore.push({
      i: row.i,
      title: row.nameRaw || row.noRaw || `#${row.i}`,
      dest: row.destRaw,
      score: Math.max(0, round1(100 - lost)),
      lost: round1(lost),
      claim: c.claim,
      expected: c.expectedTotal,
      gap: c.expectedTotal == null ? null : Math.round(c.claim - c.expectedTotal),
      verdict: rowVerdict(row, r, cls.get(row.i)) === "clear" && overlap ? "overlap" : rowVerdict(row, r, cls.get(row.i)),
      flags: {
        order: flags.order.has(row.i),
        period: flags.period.has(row.i),
        fare: flags.fare.has(row.i),
        stay: flags.stay.has(row.i),
        pay: flags.pay.has(row.i),
        overlap: flags.overlap.has(row.i),
        settle: flags.settle.has(row.i),
        proof: flags.proof.has(row.i),
      },
    });
  }

  const counts = { high: 0, med: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;

  const claimed = rows.reduce((s, row) => s + cls.get(row.i).claim, 0);
  const expected = rows.reduce((s, row) => s + (cls.get(row.i).expectedTotal || 0), 0);
  const excess = rows.reduce((s, row) => {
    const c = cls.get(row.i);
    if (c.expectedTotal == null) return s;
    return s + Math.max(0, Math.round(c.claim - c.expectedTotal));
  }, 0);

  const stats = {
    rows: rows.length,
    people: new Set(rows.map((row) => cls.get(row.i).nameKey).filter(Boolean)).size,
    claimed, expected: Math.round(expected), excess,
    overPay: rows.filter((row) => { const c = cls.get(row.i); return c.exp.ok && (c.dailyClaim || 0) + (c.mealClaim || 0) > c.exp.daily + c.exp.meal - (c.cut || 0); }).length,
    nights: rows.reduce((s, row) => s + (cls.get(row.i).nights || 0), 0),
    multiDay: rows.filter((row) => (cls.get(row.i).nights || 0) >= 1).length,
    sameDay: rows.filter((row) => cls.get(row.i).nights === 0 && cls.get(row.i).exp.ok).length,
    missingProof: rows.filter((row) => cls.get(row.i).proof === "none").length,
    missingOrder: rows.filter((row) => !cls.get(row.i).hasOrder).length,
    late: rows.filter((row) => { const c = cls.get(row.i); return c.settleDays !== null && c.settleDays > r.settleDays; }).length,
    unsettled: rows.filter((row) => cls.get(row.i).settled.kind !== "date").length,
    overlaps: findings.filter((f) => f.code === "period_overlap").reduce((s, f) => s + f.rows.length, 0) / 2,
    findings: findings.length,
    highCount: counts.high,
    medCount: counts.med,
    lowCount: counts.low,
    worst: rowScore.slice().sort((x, y) => x.score - y.score)[0] || null,
    avgRow: round1(rowScore.reduce((s, x) => s + x.score, 0) / Math.max(1, rowScore.length)),
    rates: r,
  };

  const order = { high: 0, med: 1, low: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);

  return { ok: true, score, grade: gradeOf(score), band: bandOf(score), axes, findings, rows, rowScore, stats, rates: r, ruleDate: RULE_DATE, version: VERSION };
}

export function rowVerdict(row, rates = RATES, c = null) {
  const k = c || classifyRow(row, rates);
  if (!k.hasName || !k.hasOrder) return "order";
  if (k.from.kind !== "date" || k.to.kind !== "date" || k.exp.ok === false) return "period";
  if (k.fare === null || k.fare < 0) return "fare";
  if (k.proof === "none") return "proof";
  if (k.exp.ok) {
    const diff = (k.dailyClaim || 0) + (k.mealClaim || 0) - (k.exp.daily + k.exp.meal - (k.cut || 0));
    if (diff > 0) return "pay";
  }
  if (k.nights >= 1 && !k.stayClaim) return "stay";
  if (k.settled.kind !== "date") return "settle";
  if (k.settleDays !== null && (k.settleDays < 0 || k.settleDays > rates.settleDays)) return "settle";
  return "clear";
}

export function toCsv(r, lang = "ko") {
  const en = lang === "en";
  const head = en
    ? ["Row", "No", "Traveller", "Unit", "Destination", "Purpose", "Order no", "From", "To", "Fare", "Lodging", "Per diem", "Meals", "Deduction", "Settled", "Proof", "Note", "Verdict", "Claimed", "Expected", "Gap", "Row score"]
    : ["행", "연번", "성명", "소속", "출장지", "목적", "명령번호", "출발", "귀임", "운임", "숙박비", "일비", "식비", "감액", "정산일", "증빙", "비고", "판정", "청구 합계", "기준 금액", "차이", "행 점수"];
  const vmap = en
    ? { order: "authority", period: "dates", fare: "fare", proof: "receipts", pay: "per diem", stay: "lodging", settle: "settlement", clear: "clear" }
    : { order: "근거", period: "기간", fare: "운임", proof: "증빙", pay: "일비·식비", stay: "숙박", settle: "정산", clear: "정상" };
  const lines = [head.join(",")];
  for (const row of r.rows) {
    const rs = r.rowScore.find((x) => x.i === row.i) || { score: 0, claim: 0, expected: null, gap: null, verdict: "clear" };
    const cells = [
      String(row.i), row.noRaw, row.nameRaw, row.unitRaw, row.destRaw, row.purposeRaw, row.orderRaw,
      row.fromRaw, row.toRaw, row.fareRaw, row.stayRaw, row.dailyRaw, row.mealRaw, row.cutRaw,
      row.settledRaw, row.proofRaw, row.noteRaw,
      vmap[rs.verdict] || "",
      String(rs.claim), rs.expected == null ? "" : String(rs.expected), rs.gap == null ? "" : String(rs.gap),
      rs.score.toFixed(1),
    ];
    lines.push(cells.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(","));
  }
  return lines.join("\n") + "\n";
}
