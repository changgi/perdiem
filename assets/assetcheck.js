/*!
 * assetcheck.js — 공공 물품·자산 관리 대장의 셈.
 * 화면(app.js)은 이 파일의 analyze·toCsv·AXES 만 쓴다. 서버·외부 요청 없음.
 *
 * 근거는 다음이다.
 *  · 「물품관리법」 제8조와 같은 법 시행령은 각 기관이 물품을 품명·수량·가격·제조번호 등으로
 *    물품대장에 등록하고, 제12조는 물품의 정수(定數)를 정하고 연 1회 이상 정수 조사를 하도록
 *    하며, 제25조 이하는 불용품의 결정과 처분 절차를 둔다. 「공유재산 및 물품 관리법」도
 *    물품의 취득·보관·사용·처분을 장부로 관리하도록 한다.
 *  · 기록관은 서고·보존과학실·전시실의 장비와 가구를 함께 가진다. 스캐너와 항온항습기와
 *    이동식 서가는 기록물을 지키는 설비이므로, 대장에 번호와 소재와 관리자가 없으면
 *    고장 난 장비를 아무도 찾지 못하고, 실사에서 빠진 물품은 다음 해에도 빠진다.
 *  · 이 도구는 대장에 적힌 글자와 수치만 센다. 물품을 실제로 세거나 감정하지 않으며,
 *    기관이 정한 내용연수와 실사 주기가 있으면 그 값이 우선이다. 낮은 점수는 "이 물품이
 *    아직 어디 있는지 다시 보라"는 뜻이지, 담당자의 평가가 아니다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-10";

export const AXES = [
  { key: "identity", ko: "식별·번호", en: "Identity & number", max: 12 },
  { key: "acquisition", ko: "취득·가액", en: "Acquisition & cost", max: 14 },
  { key: "placement", ko: "부서·소재·관리자", en: "Unit, place & custodian", max: 14 },
  { key: "life", ko: "내용연수·경과", en: "Service life & age", max: 12 },
  { key: "label", ko: "라벨·표시", en: "Label & marking", max: 10 },
  { key: "stocktake", ko: "실사·확인", en: "Stocktake & check", max: 14 },
  { key: "disposal", ko: "불용·처분", en: "Disposal", max: 12 },
  { key: "record", ko: "감가·이력", en: "Depreciation & history", max: 12 },
];

const COLS = {
  no: ["물품번호", "관리번호", "자산번호", "번호", "품목번호", "no", "asset no", "id", "tag"],
  name: ["품명", "물품명", "명칭", "품목", "name", "item", "asset", "description"],
  cat: ["분류", "품목분류", "자산분류", "종류", "category", "class", "type"],
  acq: ["취득일", "취득일자", "구입일", "등록일", "acquired", "acquisition date", "date acquired", "purchased"],
  cost: ["취득가", "취득가액", "구입가", "가격", "단가", "금액", "cost", "price", "value", "amount"],
  method: ["취득방법", "취득구분", "구입방법", "방법", "method", "acquisition method", "how acquired"],
  dept: ["사용부서", "부서", "관리부서", "사용과", "dept", "department", "unit"],
  loc: ["설치장소", "소재", "장소", "보관장소", "location", "place", "where", "room"],
  custodian: ["관리자", "물품관리자", "사용자", "담당자", "custodian", "keeper", "holder", "manager"],
  life: ["내용연수", "내용년수", "사용연한", "감가연수", "life", "life yrs", "life (yrs)", "service life", "useful life", "years"],
  dep: ["감가상각률", "감가율", "상각률", "감가상각", "depreciation", "depreciation rate", "dep %"],
  label: ["라벨", "표시", "라벨부착", "자산표시", "label", "tag", "marking"],
  check: ["실사일", "실사", "확인일", "정수조사일", "stocktake", "check date", "counted", "inspection date"],
  result: ["실사결과", "확인결과", "조사결과", "상태", "result", "stocktake result", "status"],
  repair: ["수리이력", "수리", "정비이력", "repair", "repair history", "maintenance"],
  dispose: ["불용일", "처분일", "폐기일", "disposed", "disposal date", "retired"],
  dmethod: ["처분방법", "불용방법", "처리방법", "disposal method", "method of disposal"],
  approval: ["승인", "처분승인", "불용승인", "결재", "approval", "approved", "authorised"],
  note: ["비고", "메모", "note", "remark"],
};

const norm = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const low = (s) => norm(s).toLowerCase();
const hkey = (s) => low(s).replace(/[\s·・.\-_/()[\]{}%]/g, "");

const NONE = /^(없음|없|무|미기재|미정|미해당|해당\s*없음|해당없음|비해당|알\s*수\s*없음|no|none|n|-|—|na|n\/a|not set|not applicable|unknown)$/i;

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
  if (map.no === undefined && map.name === undefined && map.cost === undefined) return { ok: false, error: "header" };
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
      catRaw: pick("cat"),
      acqRaw: pick("acq"),
      costRaw: pick("cost"),
      methodRaw: pick("method"),
      deptRaw: pick("dept"),
      locRaw: pick("loc"),
      custodianRaw: pick("custodian"),
      lifeRaw: pick("life"),
      depRaw: pick("dep"),
      labelRaw: pick("label"),
      checkRaw: pick("check"),
      resultRaw: pick("result"),
      repairRaw: pick("repair"),
      disposeRaw: pick("dispose"),
      dmethodRaw: pick("dmethod"),
      approvalRaw: pick("approval"),
      noteRaw: pick("note"),
    });
  }
  if (!rows.length) return { ok: false, error: "empty" };
  return { ok: true, header, map, rows, delim };
}

/* ── 값 해석 ─────────────────────────────────────────── */
export function parseNumber(raw) {
  const s = norm(raw).replace(/,/g, "");
  if (!s || NONE.test(low(s))) return null;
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

/* 분류 — 전자기기·가구·차량·장비·도서·소모품·건축물. */
const CATS = [
  { k: "electronics", re: /(전자|컴퓨터|노트북|pc|electronics?|computer)/i, ko: "전자기기" },
  { k: "furniture", re: /(가구|책상|의자|서가|furniture|desk|chair|shelf)/i, ko: "가구" },
  { k: "vehicle", re: /(차량|자동차|vehicle|car|truck)/i, ko: "차량" },
  { k: "equipment", re: /(장비|기계|설비|equipment|machine|device)/i, ko: "장비" },
  { k: "books", re: /(도서|서적|책|book)/i, ko: "도서" },
  { k: "consumable", re: /(소모품|소모|consumable|supply)/i, ko: "소모품" },
  { k: "building", re: /(건축|시설|building|structure)/i, ko: "건축물" },
];
export function parseCategory(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return { kind: "none", text: "" };
  for (const t of CATS) if (t.re.test(s)) return { kind: t.k, text: s, ko: t.ko };
  return { kind: "unknown", text: s };
}

/* 취득방법 — 구매·조달·기증·이관·임차·자체제작. */
const METHODS = [
  { k: "purchase", re: /(구매|구입|매입|purchase|bought)/i, ko: "구매" },
  { k: "procurement", re: /(조달|계약|나라장터|procurement|contract)/i, ko: "조달" },
  { k: "donation", re: /(기증|기부|donation|donated|gift)/i, ko: "기증" },
  { k: "transfer", re: /(이관|이전|transfer|transferred)/i, ko: "이관" },
  { k: "lease", re: /(임차|대여|리스|lease|leased|rent)/i, ko: "임차" },
  { k: "built", re: /(자체|제작|built|made)/i, ko: "자체제작" },
];
export function parseMethod(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return { kind: "none", text: "" };
  for (const t of METHODS) if (t.re.test(s)) return { kind: t.k, text: s, ko: t.ko };
  return { kind: "unknown", text: s };
}

export function parseLabel(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return "none";
  if (/(미부착|없|떼|분실|missing|not attached|no)/i.test(s)) return "missing";
  if (/(훼손|파손|판독\s*불가|damaged|torn|unreadable)/i.test(s)) return "damaged";
  if (/(부착|표시|있|attached|yes|ok)/i.test(s)) return "attached";
  return "unknown";
}

export function parseCheck(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return "none";
  if (/(미실사|미실시|미확인|미조사|not counted|not checked)/i.test(s)) return "none";
  if (/(불재|없음|분실|행방|missing|not found|lost)/i.test(s)) return "missing";
  if (/(이동|위치\s*변|relocated|moved)/i.test(s)) return "moved";
  if (/(확인|정상|있음|confirmed|found|ok|present)/i.test(s)) return "confirmed";
  return "unknown";
}

export function parseApproval(raw) {
  const s = norm(raw);
  if (!s || NONE.test(low(s))) return "none";
  if (/(미승인|불승인|없|반려|not approved|rejected|no)/i.test(s)) return "no";
  if (/(승인|결재|완료|approved|authorised|yes)/i.test(s)) return "yes";
  return "unknown";
}

export function hasText(raw) {
  const s = norm(raw);
  return !!s && !NONE.test(low(s));
}

const RULE_Y = 2026;
const RULE_M = 12;
const RULE_D = 10;

export function daysSince(d) {
  if (!d || !d.y || !d.m) return null;
  const a = Date.UTC(RULE_Y, RULE_M - 1, RULE_D);
  const b = Date.UTC(d.y, d.m - 1, d.d || 1);
  return Math.round((a - b) / 86400000);
}

export function beforeRule(d) {
  if (!d || !d.y) return false;
  if (d.y < RULE_Y) return true;
  if (d.y > RULE_Y) return false;
  if (!d.m) return false;
  if (d.m < RULE_M) return true;
  if (d.m > RULE_M) return false;
  if (!d.d) return false;
  return d.d < RULE_D;
}

export function yearsSince(d, days) {
  if (!d || !d.y || !d.m) return null;
  return Math.round((days / 365.25) * 10) / 10;
}

/* ── 행의 성격 ───────────────────────────────────────── */
export function classifyRow(row, ledger = null) {
  const cat = parseCategory(row.catRaw);
  const acq = parseDate(row.acqRaw);
  const check = parseDate(row.checkRaw);
  const dispose = parseDate(row.disposeRaw);
  const cost = parseNumber(row.costRaw);
  const life = parseNumber(row.lifeRaw);
  const dep = parseNumber(row.depRaw);
  const method = parseMethod(row.methodRaw);
  const label = parseLabel(row.labelRaw);
  const result = parseCheck(row.resultRaw);
  const approval = parseApproval(row.approvalRaw);
  const no = norm(row.noRaw).toUpperCase();
  const acqDays = acq.kind === "none" || acq.kind === "unknown" ? null : daysSince(acq);
  const age = yearsSince(acq, acqDays);
  const overLife = life !== null && age !== null && age > life;
  const checkDays = check.kind === "none" || check.kind === "unknown" ? null : daysSince(check);
  return {
    cat, acq, check, dispose, cost, life, dep, method, label, result, approval, age, overLife,
    hasNo: hasText(row.noRaw),
    hasName: hasText(row.nameRaw),
    hasDept: hasText(row.deptRaw),
    hasLoc: hasText(row.locRaw),
    hasCustodian: hasText(row.custodianRaw),
    hasRepair: hasText(row.repairRaw),
    hasDmethod: hasText(row.dmethodRaw),
    hasNote: hasText(row.noteRaw),
    dupNo: !!no && !!ledger && (ledger.get(no) || 0) > 1,
    acqDays, checkDays,
    disposed: dispose.kind === "date",
    checkStale: checkDays !== null && checkDays > 365,
  };
}

/* ── 점수 ─────────────────────────────────────────────── */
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

export function analyze(text) {
  const table = parseTable(text);
  if (!table.ok) return { ok: false, error: table.error };
  const rows = table.rows;
  const noCount = new Map();
  for (const r of rows) {
    const k = norm(r.noRaw).toUpperCase();
    if (k) noCount.set(k, (noCount.get(k) || 0) + 1);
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

  for (const r of rows) {
    const c = classifyRow(r, noCount);
    const sample = r.nameRaw || r.noRaw || `#${r.i}`;

    /* 1 — 식별·번호 */
    if (!c.hasNo) { flag("identity", r.i); add("no_missing", "high", r.i, { sample }); }
    if (!c.hasName) { flag("identity", r.i); add("name_missing", "high", r.i, { sample: r.noRaw || `#${r.i}` }); }
    if (c.cat.kind === "none") { flag("identity", r.i); add("cat_missing", "med", r.i, { sample }); }
    else if (c.cat.kind === "unknown") add("cat_odd", "low", r.i, { sample: c.cat.text });
    if (c.dupNo) { flag("identity", r.i); add("dup_no", "high", r.i, { sample: r.noRaw }); }

    /* 2 — 취득·가액 */
    if (c.acq.kind === "none") { flag("acquisition", r.i); add("acq_missing", "high", r.i, { sample }); }
    else if (c.acq.kind === "unknown") { flag("acquisition", r.i); add("acq_odd", "med", r.i, { sample: r.acqRaw }); }
    else if (beforeRule(c.acq) === false && c.acqDays !== null && c.acqDays < 0) add("acq_future", "low", r.i, { sample: r.acqRaw });
    if (c.cost === null) { flag("acquisition", r.i); add("cost_missing", "med", r.i, { sample }); }
    else if (c.cost < 0) { flag("acquisition", r.i); add("cost_odd", "high", r.i, { sample: r.costRaw }); }
    else if (c.cost === 0) { flag("acquisition", r.i); add("cost_zero", "med", r.i, { sample }); }
    if (c.method.kind === "none") { flag("acquisition", r.i); add("method_missing", "med", r.i, { sample }); }
    else if (c.method.kind === "unknown") add("method_odd", "low", r.i, { sample: c.method.text });

    /* 3 — 부서·소재·관리자 */
    if (!c.hasDept) { flag("placement", r.i); add("dept_missing", "med", r.i, { sample }); }
    if (!c.hasLoc) { flag("placement", r.i); add("loc_missing", "high", r.i, { sample }); }
    if (!c.hasCustodian) { flag("placement", r.i); add("custodian_missing", "high", r.i, { sample }); }

    /* 4 — 내용연수·경과 */
    if (c.life === null) { flag("life", r.i); add("life_missing", "med", r.i, { sample }); }
    if (c.overLife) { flag("life", r.i); add("over_life", "med", r.i, { sample, age: c.age, life: c.life }); }

    /* 5 — 라벨·표시 */
    if (c.label === "none" || c.label === "unknown") { flag("label", r.i); add("label_missing", "med", r.i, { sample }); }
    else if (c.label === "missing") { flag("label", r.i); add("label_missing", "med", r.i, { sample }); }
    else if (c.label === "damaged") { flag("label", r.i); add("label_damaged", "med", r.i, { sample }); }

    /* 6 — 실사·확인 */
    if (c.check.kind === "none") { flag("stocktake", r.i); add("check_missing", "high", r.i, { sample }); }
    else if (c.check.kind === "unknown") { flag("stocktake", r.i); add("check_odd", "med", r.i, { sample: r.checkRaw }); }
    else if (c.checkStale) { flag("stocktake", r.i); add("check_stale", "med", r.i, { sample: r.checkRaw, days: c.checkDays }); }
    if (c.result === "none" || c.result === "unknown") { flag("stocktake", r.i); add("result_missing", "med", r.i, { sample }); }
    else if (c.result === "missing") { flag("stocktake", r.i); add("result_missing_asset", "high", r.i, { sample }); }
    else if (c.result === "moved") { flag("stocktake", r.i); add("result_moved", "med", r.i, { sample }); }

    /* 7 — 불용·처분 */
    if (c.dispose.kind === "unknown") add("dispose_odd", "low", r.i, { sample: r.disposeRaw });
    if (c.disposed) {
      if (c.acq.kind === "date" && c.dispose.y && (c.dispose.y * 372 + c.dispose.m * 31 + (c.dispose.d || 1)) < (c.acq.y * 372 + c.acq.m * 31 + (c.acq.d || 1))) {
        flag("disposal", r.i);
        add("dispose_before_acq", "high", r.i, { sample: r.disposeRaw });
      }
      if (!c.hasDmethod) { flag("disposal", r.i); add("dispose_method_missing", "high", r.i, { sample }); }
      if (c.approval !== "yes") { flag("disposal", r.i); add("dispose_approval_missing", "high", r.i, { sample }); }
    }

    /* 8 — 감가·이력 */
    if (c.dep === null) { flag("record", r.i); add("dep_missing", "med", r.i, { sample }); }
    else if (c.dep < 0 || c.dep > 100) { flag("record", r.i); add("dep_odd", "med", r.i, { value: c.dep }); }
  }

  const axes = {};
  for (const a of AXES) {
    const ratio = rows.length > 0 ? Math.min(1, flags[a.key].size / rows.length) : 0;
    axes[a.key] = round1(a.max * (1 - ratio));
  }
  const score = round1(AXES.reduce((s, a) => s + axes[a.key], 0));

  const rowScore = [];
  for (const r of rows) {
    const c = classifyRow(r, noCount);
    let lost = 0;
    if (!c.hasNo) lost += 8;
    if (!c.hasName) lost += 8;
    if (c.cat.kind === "none") lost += 3;
    else if (c.cat.kind === "unknown") lost += 2;
    if (c.dupNo) lost += 6;
    if (c.acq.kind === "none") lost += 6;
    else if (c.acq.kind === "unknown") lost += 4;
    if (c.cost === null) lost += 4;
    else if (c.cost <= 0) lost += 4;
    if (c.method.kind === "none") lost += 3;
    else if (c.method.kind === "unknown") lost += 2;
    if (!c.hasDept) lost += 3;
    if (!c.hasLoc) lost += 5;
    if (!c.hasCustodian) lost += 5;
    if (c.life === null) lost += 4;
    if (c.overLife) lost += 4;
    if (c.label === "none" || c.label === "unknown") lost += 4;
    else if (c.label === "missing") lost += 4;
    else if (c.label === "damaged") lost += 3;
    if (c.check.kind === "none") lost += 5;
    else if (c.check.kind === "unknown") lost += 3;
    else if (c.checkStale) lost += 3;
    if (c.result === "none" || c.result === "unknown") lost += 3;
    else if (c.result === "missing") lost += 6;
    else if (c.result === "moved") lost += 3;
    if (c.disposed) {
      if (!c.hasDmethod) lost += 5;
      if (c.approval !== "yes") lost += 5;
    }
    if (c.dep === null) lost += 3;
    else if (c.dep < 0 || c.dep > 100) lost += 3;
    rowScore.push({
      i: r.i,
      title: r.nameRaw || r.noRaw || `#${r.i}`,
      score: Math.max(0, round1(100 - lost)),
      lost: round1(lost),
      cat: c.cat.kind,
      disposed: c.disposed,
    });
  }

  const counts = { high: 0, med: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;

  const stats = {
    rows: rows.length,
    value: rows.reduce((s, r) => s + (parseNumber(r.costRaw) || 0), 0),
    missing: rows.filter((r) => classifyRow(r, noCount).result === "missing").length,
    overLife: rows.filter((r) => classifyRow(r, noCount).overLife).length,
    unlabeled: rows.filter((r) => ["none", "unknown", "missing", "damaged"].includes(classifyRow(r, noCount).label)).length,
    checkDue: rows.filter((r) => { const c = classifyRow(r, noCount); return c.check.kind === "none" || c.checkStale; }).length,
    disposed: rows.filter((r) => classifyRow(r, noCount).disposed).length,
    disposalOpen: rows.filter((r) => { const c = classifyRow(r, noCount); return c.disposed && (!c.hasDmethod || c.approval !== "yes"); }).length,
    noCustodian: rows.filter((r) => !classifyRow(r, noCount).hasCustodian).length,
    findings: findings.length,
    highCount: counts.high,
    medCount: counts.med,
    lowCount: counts.low,
    worst: rowScore.slice().sort((x, y) => x.score - y.score)[0] || null,
    avgRow: round1(rowScore.reduce((s, x) => s + x.score, 0) / Math.max(1, rowScore.length)),
    places: new Set(rows.map((r) => norm(r.locRaw)).filter(Boolean)).size,
  };

  const order = { high: 0, med: 1, low: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    ok: true, score, grade: gradeOf(score), band: bandOf(score), axes, findings,
    rows, rowScore, stats, ruleDate: RULE_DATE, version: VERSION,
  };
}

export function rowVerdict(row, ledger = null) {
  const c = classifyRow(row, ledger);
  if (!c.hasNo || !c.hasName) return "identity";
  if (c.cat.kind === "none") return "category";
  if (c.result === "missing") return "missing";
  if (c.check.kind === "none" || c.checkStale) return "stocktake";
  if (c.disposed && (!c.hasDmethod || c.approval !== "yes")) return "disposal";
  if (!c.hasLoc || !c.hasCustodian) return "placement";
  if (c.overLife) return "life";
  if (["none", "unknown", "missing", "damaged"].includes(c.label)) return "label";
  if (c.acq.kind === "none" || c.cost === null || c.cost <= 0) return "acquisition";
  if (c.dep === null) return "record";
  return "clear";
}

export function toCsv(r, lang = "ko") {
  const en = lang === "en";
  const head = en
    ? ["Row", "Asset no", "Item", "Category", "Acquired", "Cost", "Method", "Unit", "Location", "Custodian", "Life (yrs)", "Depreciation %", "Label", "Stocktake", "Result", "Repair", "Disposed", "Disposal method", "Approval", "Note", "Verdict", "Row score"]
    : ["행", "물품번호", "품명", "분류", "취득일", "취득가", "취득방법", "사용부서", "설치장소", "관리자", "내용연수", "감가상각률", "라벨", "실사일", "실사결과", "수리이력", "불용일", "처분방법", "승인", "비고", "판정", "행 점수"];
  const vmap = en
    ? { identity: "no number/name", category: "category", missing: "not found", stocktake: "stocktake", disposal: "disposal open", placement: "place/custodian", life: "over life", label: "label", acquisition: "acquisition", record: "depreciation", clear: "clear" }
    : { identity: "번호·품명 없음", category: "분류", missing: "불재", stocktake: "실사", disposal: "처분 미비", placement: "소재·관리자", life: "내용연수 초과", label: "라벨", acquisition: "취득·가액", record: "감가", clear: "정상" };
  const counts = new Map();
  for (const row of r.rows) {
    const k = norm(row.noRaw).toUpperCase();
    if (k) counts.set(k, (counts.get(k) || 0) + 1);
  }
  const lines = [head.join(",")];
  for (const row of r.rows) {
    const rs = r.rowScore.find((x) => x.i === row.i) || { score: 0 };
    const cells = [
      String(row.i), row.noRaw, row.nameRaw, row.catRaw, row.acqRaw, row.costRaw, row.methodRaw, row.deptRaw,
      row.locRaw, row.custodianRaw, row.lifeRaw, row.depRaw, row.labelRaw, row.checkRaw, row.resultRaw,
      row.repairRaw, row.disposeRaw, row.dmethodRaw, row.approvalRaw, row.noteRaw,
      vmap[rowVerdict(row, counts)] || "", rs.score.toFixed(1),
    ];
    lines.push(cells.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(","));
  }
  return lines.join("\n") + "\n";
}
