/*!
 * app.js — Perdiem 화면. 셈은 perdiem.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, toCsv, AXES, classifyRow, RATES } from "./perdiem.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");
const pl = (n, one, many) => `${NF.format(n)} ${n === 1 ? one : many}`;
const rw = (n) => pl(n, "trip", "trips");
const money = (v) => (EN ? `KRW ${NF.format(Math.round(v || 0))}` : `${NF.format(Math.round(v || 0))}원`);
const sign = (v) => (v > 0 ? (EN ? `+KRW ${NF.format(v)}` : `+${NF.format(v)}원`) : (EN ? `−KRW ${NF.format(-v)}` : `−${NF.format(-v)}원`));

let state = null;
let filter = "all";
let codeFilter = "all";

const d1 = (v) => Number(v).toFixed(1);
const clip = (s, n) => {
  const t = String(s || "");
  return t.length > n ? t.slice(0, n) + "…" : t;
};

const T = {
  ko: {
    ready: (s) => `출장 ${NF.format(s.stats.rows)}건 · 초과 청구 ${NF.format(s.stats.overPay)} · 기한 초과 ${NF.format(s.stats.late)} · 증빙 없음 ${NF.format(s.stats.missingProof)} · 기준 ${s.ruleDate}`,
    empty: "출장 여비 정산 대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: "머리글에서 성명·운임·출발일시 가운데 하나도 찾지 못했습니다. 첫 줄에 열 이름을 적어 주세요.",
    emptyTable: "대장에 읽을 행이 없습니다.",
    scoreNote: (v) => `규칙 ${v} · 신호 8`,
    axesNote: (p) => `${p} / 8 신호`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "지적한 자리가 없습니다. 남은 것은 기관 단가를 확인하고 다음 분기에 같은 대장을 다시 도는 몫입니다.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.ko }), {}),
    code: {
      name_missing: { title: (d) => `성명이 없는 행 ${NF.format(d.n)}건`, text: () => `누가 다녀온 출장인지 없으면 여비를 지급할 대상이 없습니다.` },
      order_missing: { title: (d) => `명령번호가 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 출장 명령 없이 다녀온 것으로 남습니다. 명령번호나 근거를 적으세요.` },
      purpose_missing: { title: (d) => `목적이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 왜 다녀왔는지 없습니다. 공무와 무관한 사적 경비로 보일 수 있습니다.` },
      dest_missing: { title: (d) => `출장지가 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 어디로 다녀왔는지 없습니다.` },
      unit_missing: { title: (d) => `소속이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 어느 부서의 출장인지 없습니다.` },
      time_missing: { title: (d) => `출발·귀임이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 날짜와 시각이 있어야 일비·식비 구간을 셀 수 있습니다.` },
      time_reverse: { title: (d) => `귀임이 출발보다 이른 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 순서가 뒤바뀌었습니다. 시각을 확인하세요.` },
      time_rough: { title: (d) => `시각 없이 날짜만 적힌 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 당일 출장은 시각이 있어야 반나절과 종일을 가릅니다.` },
      fare_missing: { title: (d) => `운임이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 교통비가 비어 있습니다. 자차라면 0으로 적고 비고에 사유를 남기세요.` },
      fare_odd: { title: (d) => `운임이 음수인 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 음수 금액은 오기입니다.` },
      fare_zero: { title: (d) => `운임이 0원인 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 자차·도보라면 비고에 사유를 적어 두세요.` },
      proof_missing: { title: (d) => `증빙이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 영수증이 없으면 실비를 증명할 수 없습니다.` },
      proof_partial: { title: (d) => `증빙이 일부만 붙은 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 일부만 붙었습니다. 빠진 영수증을 채우세요.` },
      stay_missing: { title: (d) => `1박 이상인데 숙박비가 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — ${NF.format(d.nights || 0)}박인데 숙박비가 0입니다. 숙박을 제공받았다면 감액에 적으세요.` },
      stay_cap: { title: (d) => `숙박 상한을 넘은 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 상한 ${money(d.cap || 0)}을 ${money(d.over || 0)} 넘었습니다.` },
      stay_not_needed: { title: (d) => `당일 출장에 숙박비가 붙은 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 같은 날 돌아왔는데 숙박비가 청구되었습니다.` },
      pay_over: { title: (d) => `일비·식비를 기준보다 많이 청구한 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 기준보다 ${money(d.diff || 0)} 많습니다. 시간 구간(4시간·8시간)이나 감액을 확인하세요.` },
      pay_under: { title: (d) => `일비·식비를 기준보다 적게 청구한 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 기준보다 ${money(d.diff || 0)} 적습니다. 감액이라면 사유를 남기세요.` },
      cut_odd: { title: (d) => `감액이 기준 금액보다 큰 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 감액이 일비·식비·숙박 기준을 넘습니다.` },
      dup_order: { title: (d) => `같은 사람이 같은 명령번호를 두 번 쓴 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 한 출장을 나눠 적은 것인지, 명령을 새로 받은 것인지 확인하세요.` },
      period_overlap: { title: (d) => `출장 기간이 겹치는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 같은 사람의 두 출장이 포개집니다. 한 사람이 같은 시간에 두 곳에 있을 수 없습니다.` },
      settle_missing: { title: (d) => `정산일이 없는 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 귀임 뒤 정산서를 냈는지 알 수 없습니다.` },
      settle_odd: { title: (d) => `정산일을 읽지 못한 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 2026-11-10처럼 적어 주세요.` },
      settle_before: { title: (d) => `귀임 전에 정산한 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 돌아오기 전에 정산할 수 없습니다.` },
      settle_late: { title: (d) => `정산이 30일을 넘긴 행 ${NF.format(d.n)}건`, text: (d) => `“${d.sample || "—"}” — 귀임 뒤 ${NF.format(d.days || 0)}일 만에 정산했습니다. 기한과 사유를 확인하세요.` },
    },
    fixLost: (v) => `−${d1(v)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 기관 단가를 확인하고 다음 분기에 같은 대장을 다시 도는 몫입니다.",
    fixNote: (n) => `${NF.format(n)}건 확인`,
    next: {
      order: "명령번호와 목적, 출장지를 행마다 채웁니다. 명령 없이 다녀온 출장은 근거를 먼저 받습니다.",
      period: "출발과 귀임을 날짜·시각으로 적습니다. 뒤바뀐 시각은 현장 기록으로 확인해 고칩니다.",
      fare: "운임을 실비로 적고 영수증을 붙입니다. 자차·도보는 0으로 적고 비고에 사유를 남깁니다.",
      stay: "1박 이상이면 숙박 영수증을 받아 상한 안에서 청구하고, 당일 출장의 숙박비는 지웁니다.",
      pay: "시간 구간(4시간·8시간)과 감액을 다시 계산해 일비·식비를 맞춥니다.",
      overlap: "같은 날 겹친 출장은 하나로 합치거나 명령을 나누고, 중복 명령번호를 정리합니다.",
      settle: "귀임 뒤 30일 안에 정산하고, 기한을 넘긴 건은 사유를 붙입니다.",
      proof: "영수증을 모두 붙입니다. 일부만 붙은 정산서는 빠진 것을 채웁니다.",
    },
    report: (r) => [
      `출장 ${NF.format(r.stats.rows)}건(${NF.format(r.stats.people)}명)을 근거·기록, 기간·시간, 운임, 숙박, 일비·식비, 겹침·중복, 정산 기한, 증빙·서식의 여덟 신호에 견주었습니다(규칙 ${r.ruleDate}).`,
      `청구 합계는 ${money(r.stats.claimed)}이고, 단가(일비 ${money(r.rates.daily)}·식비 ${money(r.rates.meal)}·숙박 상한 ${money(r.rates.stay)})로 다시 세운 기준 금액은 ${money(r.stats.expected)}입니다. 기준을 넘긴 금액은 ${money(r.stats.excess)}이고, 일비·식비를 기준보다 많이 청구한 출장은 ${NF.format(r.stats.overPay)}건입니다.`,
      `1박 이상 출장은 ${NF.format(r.stats.multiDay)}건(모두 ${NF.format(r.stats.nights)}박), 당일 출장은 ${NF.format(r.stats.sameDay)}건입니다. 명령번호가 없는 출장 ${NF.format(r.stats.missingOrder)}건, 증빙이 없는 출장 ${NF.format(r.stats.missingProof)}건, 정산하지 않은 출장 ${NF.format(r.stats.unsettled)}건, 기한을 넘긴 출장 ${NF.format(r.stats.late)}건입니다. 지적은 모두 ${NF.format(r.stats.findings)}가지(높음 ${NF.format(r.stats.highCount)}·보통 ${NF.format(r.stats.medCount)}·낮음 ${NF.format(r.stats.lowCount)})이며, 행 점수 평균은 ${d1(r.stats.avgRow)}점, 가장 낮은 행은 ${r.stats.worst ? `${r.stats.worst.i}번 “${r.stats.worst.title}” ${d1(r.stats.worst.score)}점` : "—"}입니다.`,
      `판정은 ${r.score.toFixed(1)} ${r.grade}입니다: ${AXES.map((s) => `${s.ko} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      `이 도구는 대장의 글자와 수치만 셉니다. 영수증을 검증하거나 실제로 다녀왔는지 확인하지 않으며, 담당자를 평가하지 않습니다. 단가는 화면에서 넣은 값이고 기본값은 예시이며, 기관 규정의 별표와 다르면 그 값이 우선입니다. 이 페이지는 감사나 인사 평가가 아닙니다.`,
    ],
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 골라 직접 복사해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedTxt: "텍스트를 저장했습니다.",
    savedJson: "JSON을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "2MB가 넘는 파일입니다. 필요한 부분만 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    mapNote: (a) => `${NF.format(a)}행`,
    identNote: (n) => `${NF.format(n)}행`,
    identEmpty: "조건에 맞는 행이 없습니다.",
    identHint: (n) => (n ? `${NF.format(n)}행을 보여 줍니다. “근거”는 명령번호·목적·출장지가 빠진 행, “기간”은 출발·귀임이 없거나 뒤바뀐 행, “운임”은 운임이 없거나 0원·음수인 행, “숙박”은 숙박이 빠졌거나 상한을 넘거나 필요 없는 행, “일비·식비”는 시간 구간과 청구액이 어긋난 행, “겹침”은 기간이 겹치거나 명령이 중복된 행, “기한”은 정산일이 없거나 30일을 넘긴 행, “증빙”은 영수증이 없거나 일부만 붙은 행입니다.` : "—"),
    band: {
      ready: "결재해도 되는 대장 — 남은 것은 기관 단가 확인",
      partial: "금액은 서지만 어긋난 자리가 있는 대장 — 시간과 숙박부터 보세요",
      poor: "근거와 금액을 다시 세워야 하는 대장 — 명령과 시각부터 채우세요",
    },
    verdict: { order: "근거", period: "기간", fare: "운임", proof: "증빙", pay: "일비·식비", stay: "숙박", settle: "정산", overlap: "겹침", clear: "정상" },
    countCell: (n) => (n ? `${NF.format(n)}` : "0"),
    noDate: "—",
  },
  en: {
    ready: (s) => `${NF.format(s.stats.rows)} trips · ${NF.format(s.stats.overPay)} over-claimed · ${NF.format(s.stats.late)} late · ${NF.format(s.stats.missingProof)} without receipts · rules ${s.ruleDate}`,
    empty: "Waiting for a travel expense ledger.",
    noDoc: "No ledger to judge.",
    badHeader: "No traveller, fare or departure column in the header. Put column names on the first line.",
    emptyTable: "The ledger has no rows to read.",
    scoreNote: (v) => `rules ${v} · 8 signals`,
    axesNote: (p) => `${p} / 8 signals`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "No finding was raised. What remains is confirming the institutional rates and running the same ledger again next quarter.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.en }), {}),
    code: {
      name_missing: { title: (d) => `${rw(d.n)} without a traveller`, text: () => `Without a name there is nobody to pay the expenses to.` },
      order_missing: { title: (d) => `${rw(d.n)} without an order number`, text: (d) => `“${d.sample || "—"}” — the trip stands as one taken without an order. Write the order or authority.` },
      purpose_missing: { title: (d) => `${rw(d.n)} without a purpose`, text: (d) => `“${d.sample || "—"}” — why the trip was made is missing. Without it the cost can look private.` },
      dest_missing: { title: (d) => `${rw(d.n)} without a destination`, text: (d) => `“${d.sample || "—"}” — where the trip went is missing.` },
      unit_missing: { title: (d) => `${rw(d.n)} without a unit`, text: (d) => `“${d.sample || "—"}” — which unit made the trip is missing.` },
      time_missing: { title: (d) => `${rw(d.n)} without departure or return`, text: (d) => `“${d.sample || "—"}” — a date and time are needed to count the per diem band.` },
      time_reverse: { title: (d) => `${rw(d.n)} returning before departure`, text: (d) => `“${d.sample || "—"}” — the order is reversed. Check the times.` },
      time_rough: { title: (d) => `${rw(d.n)} with a date but no time`, text: (d) => `“${d.sample || "—"}” — a same-day trip needs times to tell a half day from a full one.` },
      fare_missing: { title: (d) => `${rw(d.n)} without a fare`, text: (d) => `“${d.sample || "—"}” — the travel cost is blank. If it was by private car, write 0 and note why.` },
      fare_odd: { title: (d) => `${rw(d.n)} with a negative fare`, text: (d) => `“${d.sample || "—"}” — a negative amount is a keying error.` },
      fare_zero: { title: (d) => `${rw(d.n)} with a zero fare`, text: (d) => `“${d.sample || "—"}” — if it was by private car or on foot, note the reason.` },
      proof_missing: { title: (d) => `${rw(d.n)} without a receipt`, text: (d) => `“${d.sample || "—"}” — without a receipt the actual cost cannot be shown.` },
      proof_partial: { title: (d) => `${rw(d.n)} with partial receipts`, text: (d) => `“${d.sample || "—"}” — only some are attached. Add the missing ones.` },
      stay_missing: { title: (d) => `${rw(d.n)} with a night or more and no lodging`, text: (d) => `“${d.sample || "—"}” — ${NF.format(d.nights || 0)} nights and no lodging cost. If lodging was provided, put it in the deduction.` },
      stay_cap: { title: (d) => `${rw(d.n)} over the lodging cap`, text: (d) => `“${d.sample || "—"}” — ${money(d.over || 0)} over the ${money(d.cap || 0)} cap.` },
      stay_not_needed: { title: (d) => `${rw(d.n)} claiming lodging on a day trip`, text: (d) => `“${d.sample || "—"}” — the trip returned the same day but lodging is claimed.` },
      pay_over: { title: (d) => `${rw(d.n)} claiming more per diem and meals than the band`, text: (d) => `“${d.sample || "—"}” — ${money(d.diff || 0)} above the basis. Check the 4-hour and 8-hour bands, or the deduction.` },
      pay_under: { title: (d) => `${rw(d.n)} claiming less per diem and meals than the band`, text: (d) => `“${d.sample || "—"}” — ${money(d.diff || 0)} below the basis. If it is a deduction, note the reason.` },
      cut_odd: { title: (d) => `${rw(d.n)} with a deduction above the basis`, text: (d) => `“${d.sample || "—"}” — the deduction exceeds the per diem, meals and lodging basis.` },
      dup_order: { title: (d) => `${rw(d.n)} reusing one order number`, text: (d) => `“${d.sample || "—"}” — check whether one trip was split or a new order was issued.` },
      period_overlap: { title: (d) => `${rw(d.n)} with overlapping dates`, text: (d) => `“${d.sample || "—"}” — two trips of the same person overlap. One person cannot be in two places at once.` },
      settle_missing: { title: (d) => `${rw(d.n)} never settled`, text: (d) => `“${d.sample || "—"}” — there is no record of the claim being settled after the return.` },
      settle_odd: { title: (d) => `${NF.format(d.n)} unreadable settlement dates`, text: (d) => `“${d.sample || "—"}” — write 2026-11-10.` },
      settle_before: { title: (d) => `${rw(d.n)} settled before returning`, text: (d) => `“${d.sample || "—"}” — a trip cannot be settled before it ends.` },
      settle_late: { title: (d) => `${rw(d.n)} settled over 30 days later`, text: (d) => `“${d.sample || "—"}” — settled ${NF.format(d.days || 0)} days after the return. Check the deadline and the reason.` },
    },
    fixLost: (v) => `−${d1(v)}`,
    fixEmpty: "No points were lost. What remains is confirming the institutional rates and running the same ledger again next quarter.",
    fixNote: (n) => `${NF.format(n)} findings`,
    next: {
      order: "Fill the order number, purpose and destination on every row. A trip made without an order needs the authority first.",
      period: "Write departure and return with date and time. A reversed time is checked against the site record and corrected.",
      fare: "Record the actual fare with its receipt. For a private car, write 0 and note why.",
      stay: "For a night or more, get the lodging receipt and claim within the cap; delete lodging on a day trip.",
      pay: "Recount the per diem and meals from the 4-hour and 8-hour bands and the deduction.",
      overlap: "Merge trips that overlap the same day or split their orders, and clear duplicate order numbers.",
      settle: "Settle within 30 days of return, and note the reason for any that are late.",
      proof: "Attach every receipt. A partial claim gets the missing ones added.",
    },
    report: (r) => [
      `${NF.format(r.stats.rows)} trips (${NF.format(r.stats.people)} people) were judged on authority and record, dates and hours, travel fare, lodging, per diem and meals, overlap and duplicates, settlement deadline, and receipts and form (rules ${r.ruleDate}).`,
      `The claimed total is ${money(r.stats.claimed)}; recounted at the rates (per diem ${money(r.rates.daily)}, meals ${money(r.rates.meal)}, lodging cap ${money(r.rates.stay)}) the basis is ${money(r.stats.expected)}. The amount above the basis is ${money(r.stats.excess)}, and ${NF.format(r.stats.overPay)} trips claim more per diem and meals than their band.`,
      `${NF.format(r.stats.multiDay)} trips run a night or more (${NF.format(r.stats.nights)} nights in all) and ${NF.format(r.stats.sameDay)} are day trips. Trips without an order number: ${NF.format(r.stats.missingOrder)}; without a receipt: ${NF.format(r.stats.missingProof)}; unsettled: ${NF.format(r.stats.unsettled)}; settled late: ${NF.format(r.stats.late)}. ${NF.format(r.stats.findings)} kinds of finding were raised (${NF.format(r.stats.highCount)} high, ${NF.format(r.stats.medCount)} medium, ${NF.format(r.stats.lowCount)} low); the average row scores ${d1(r.stats.avgRow)} and the weakest row is ${r.stats.worst ? `#${r.stats.worst.i} “${r.stats.worst.title}” at ${d1(r.stats.worst.score)}` : "—"}.`,
      `The verdict is ${r.score.toFixed(1)} ${r.grade}: ${AXES.map((s) => `${s.en} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      `This tool counts the ledger's words and numbers. It does not verify receipts, confirm that a trip took place, or appraise the person on duty. The rates are the values entered on the page and the defaults are examples; where the institutional schedule differs, that value prevails. This page is not an audit or a staff appraisal.`,
    ],
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedTxt: "Text saved.",
    savedJson: "JSON saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 2 MB. Paste only the part you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    mapNote: (a) => `${NF.format(a)} rows`,
    identNote: (n) => `${NF.format(n)} rows`,
    identEmpty: "No row matches the filter.",
    identHint: (n) => (n ? `${NF.format(n)} rows shown. “Authority” is a missing order, purpose or destination; “Dates” a missing or reversed departure or return; “Fare” a missing, zero or negative fare; “Lodging” a missing, over-cap or unneeded claim; “Per diem” a claim off its band; “Overlap” overlapping dates or a reused order; “Deadline” a missing settlement or one over 30 days; “Receipts” a missing or partial receipt.` : "—"),
    band: {
      ready: "A ledger that can be approved — what remains is confirming the rates",
      partial: "A ledger that adds up with places askew — start with the hours and lodging",
      poor: "A ledger whose basis must be rebuilt — start with the order and the times",
    },
    verdict: { order: "authority", period: "dates", fare: "fare", proof: "receipts", pay: "per diem", stay: "lodging", settle: "settlement", overlap: "overlap", clear: "clear" },
    countCell: (n) => (n ? `${NF.format(n)}` : "0"),
    noDate: "—",
  },
};

const t = T[EN ? "en" : "ko"];
const signalName = (key) => t.axes[key] || key;

function rates() {
  const num = (sel, fallback) => {
    const v = Number($(sel).value);
    return Number.isFinite(v) && v >= 0 ? v : fallback;
  };
  return {
    daily: num("#rate-daily", RATES.daily),
    meal: num("#rate-meal", RATES.meal),
    stay: num("#rate-stay", RATES.stay),
    settleDays: RATES.settleDays,
  };
}

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low", "#k-rows", "#k-overdue", "#k-work", "#k-path"]) $(id).textContent = "0";
  for (const id of ["#axis-bars", "#findings", "#row-chart", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#ident-table tbody").innerHTML = "";
  $("#map-note").textContent = "—";
  $("#ident-note").textContent = "—";
  $("#ident-hint").textContent = "—";
}

function run() {
  state = analyze($("#doc-text").value, rates());
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "header") $("#input-status").textContent = t.badHeader;
    else if (r && r.error === "empty") $("#input-status").textContent = t.emptyTable;
    renderEmpty();
    return;
  }
  $("#input-status").textContent = t.ready(r);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#grade").dataset.grade = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  const full = AXES.filter((s) => r.axes[s.key] >= s.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(full);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(r.stats.highCount);
  $("#c-med").textContent = String(r.stats.medCount);
  $("#c-low").textContent = String(r.stats.lowCount);

  renderAxes(r);
  renderFindings(r);
  renderRowChart(r);
  renderIdentTable(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const s of AXES) {
    const v = r.axes[s.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= s.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = signalName(s.key);
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / s.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${s.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function findingText(f) {
  const c = t.code[f.code] || { title: () => f.code, text: () => "" };
  const data = { ...f.data, n: f.rows.length || f.data.n || 0 };
  return { title: c.title(data), text: c.text(data) };
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = title;
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = text;
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function renderRowChart(r) {
  const box = $("#row-chart");
  box.innerHTML = "";
  $("#map-note").textContent = t.mapNote(r.stats.rows);
  for (const row of r.rowScore) {
    const el = document.createElement("div");
    el.className = "srow";
    el.dataset.status = row.score >= 90 ? "ok" : row.score >= 75 ? "watch" : "tight";
    el.title = `${row.i}. ${row.title}`;
    const name = document.createElement("span");
    name.className = "srow__name";
    name.textContent = String(row.i).padStart(2, "0");
    const track = document.createElement("span");
    track.className = "srow__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, row.score))}%`;
    track.appendChild(fill);
    const mark = document.createElement("b");
    mark.className = "srow__cap";
    mark.style.left = "90%";
    track.appendChild(mark);
    const val = document.createElement("span");
    val.className = "srow__val";
    val.textContent = d1(row.score);
    el.append(name, track, val);
    box.appendChild(el);
  }
  $("#k-rows").textContent = NF.format(r.stats.rows);
  $("#k-overdue").textContent = t.countCell(r.stats.overPay);
  $("#k-work").textContent = t.countCell(r.stats.late);
  $("#k-path").textContent = t.countCell(r.stats.missingProof);
}

function rsOf(r, i) {
  return r.rowScore.find((x) => x.i === i) || { score: 0, verdict: "clear", flags: {}, claim: 0, expected: null, gap: null };
}

function renderIdentTable(r) {
  const tb = $("#ident-table tbody");
  tb.innerHTML = "";
  const rows = r.rows.filter((row) => (codeFilter === "all" ? true : !!rsOf(r, row.i).flags[codeFilter]));
  $("#ident-note").textContent = t.identNote(rows.length);
  $("#ident-hint").textContent = t.identHint(rows.length);
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.textContent = t.identEmpty;
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const row of rows) {
    const rs = rsOf(r, row.i);
    const who = clip([row.nameRaw || "—", row.destRaw].filter(Boolean).join(" · "), 28);
    const period = [row.fromRaw || t.noDate, row.toRaw].filter(Boolean).join(" → ");
    const claim = `${money(rs.claim)}${rs.gap ? ` (${sign(rs.gap)})` : ""}`;
    const settle = [row.settledRaw || t.noDate, row.proofRaw || t.noDate].filter(Boolean).join(" · ");
    const cells = [
      [who, rs.flags.order ? "bad" : ""],
      [period, rs.flags.period ? "bad" : ""],
      [claim, rs.flags.fare || rs.flags.stay || rs.flags.pay ? "bad" : ""],
      [settle, rs.flags.settle || rs.flags.proof ? "bad" : ""],
      [t.verdict[rs.verdict] || rs.verdict, rs.verdict === "clear" ? "ok" : "bad"],
    ];
    const tr = document.createElement("tr");
    for (const [text, cls] of cells) {
      const td = document.createElement("td");
      td.textContent = String(text);
      if (cls) td.dataset.k = cls;
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((s) => ({ s, lost: Math.round((s.max - r.axes[s.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ s, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = signalName(s.key);
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    const n = t.next[s.key];
    next.textContent = typeof n === "function" ? n(r) : n;
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.textContent = `${title} — ${text}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state || state.ok === false) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run();
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-bad").addEventListener("click", () => useSample("bad"));
  $("#sample-bad-2").addEventListener("click", () => useSample("bad"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  for (const id of ["#rate-daily", "#rate-meal", "#rate-stay"]) {
    $(id).addEventListener("input", () => {
      if (state && state.ok !== false) run();
    });
    $(id).addEventListener("change", () => {
      if (state && state.ok !== false) run();
    });
  }

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#doc-text").value = text;
      $("#input-status").textContent = t.fileOk(text.split(/\r?\n/).filter((l) => l.trim()).length - 1);
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $$(".seg2[data-code]").forEach((b) => {
    b.addEventListener("click", () => {
      codeFilter = b.dataset.code;
      $$(".seg2[data-code]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderIdentTable(state);
    });
  });

  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-txt").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("perdiem-report.txt", t.report(state).join("\n") + "\n", "text/plain;charset=utf-8");
    $("#report-status").textContent = t.savedTxt;
  });
  $("#export-json").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const payload = {
      tool: "perdiem", version: state.version, ruleDate: state.ruleDate, rates: state.rates,
      score: state.score, grade: state.grade, band: state.band, axes: state.axes,
      stats: state.stats,
      findings: state.findings.map((f) => ({ code: f.code, severity: f.severity, rows: f.rows, data: f.data })),
      rows: state.rowScore,
    };
    download("perdiem-ledger.json", JSON.stringify(payload, null, 2) + "\n", "application/json;charset=utf-8");
    $("#report-status").textContent = t.savedJson;
  });
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Travel expenses — Perdiem" : "출장 여비 정산 — Perdiem"}\n\n` + t.report(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("perdiem-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("perdiem-ledger.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("bad", false);
