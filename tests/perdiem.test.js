import { describe, it, expect } from "vitest";
import {
  analyze, parseCsvLine, parseTable, parseMoney, parseDate, parseDateTime, parseProof, tsOf, dayDiff,
  tierOf, expectedOf, classifyRow, rowVerdict, gradeOf, bandOf, toCsv, AXES, VERSION, RULE_DATE, RATES,
} from "../assets/perdiem.js";
import { SAMPLE_BAD_KO, SAMPLE_CLEAN_KO, SAMPLE_BAD_EN, SAMPLE_CLEAN_EN } from "../data/samples.js";

const HEAD = "연번,성명,소속,출장지,목적,명령번호,출발일시,귀임일시,운임,숙박비,일비,식비,감액,정산일,증빙,비고";
const codes = (r) => r.findings.map((f) => f.code);
const finding = (r, code) => r.findings.find((f) => f.code === code);

const base = {
  no: "1", name: "김도현", unit: "관리과", dest: "서울 본원", purpose: "예산 협의", order: "2026-001",
  from: "2026-12-01 09:00", to: "2026-12-01 18:00", fare: "12000", stay: "0", daily: "25000", meal: "25000",
  cut: "0", settled: "2026-12-05", proof: "영수증", note: "",
};
const line = (over = {}) => {
  const v = { ...base, ...over };
  return [v.no, v.name, v.unit, v.dest, v.purpose, v.order, v.from, v.to, v.fare, v.stay, v.daily, v.meal, v.cut, v.settled, v.proof, v.note].join(",");
};
const one = (over, rates) => analyze(`${HEAD}\n${line(over)}`, rates);

describe("대장 읽기", () => {
  it("쉼표와 따옴표를 읽는다", () => {
    expect(parseCsvLine('"서울, 본원",1,관리과', ",")).toEqual(["서울, 본원", "1", "관리과"]);
  });
  it("탭도 읽는다", () => {
    expect(parseCsvLine("1\t김도현\t관리과", "\t")).toEqual(["1", "김도현", "관리과"]);
  });
  it("머리글 이름이 조금 달라도 알아본다", () => {
    const t = parseTable("순번,출장자,부서,방문지,사유,출장명령,출발,귀임,교통비,숙박,일비,식대,공제,정산,영수증,메모\n1,김도현,관리과,서울,협의,2026-001,2026-12-01 09:00,2026-12-01 18:00,12000,0,25000,25000,0,2026-12-05,영수증,");
    expect(t.ok).toBe(true);
    expect(t.rows[0].nameRaw).toBe("김도현");
    expect(t.rows[0].orderRaw).toBe("2026-001");
    expect(t.rows[0].fromRaw).toBe("2026-12-01 09:00");
    expect(t.rows[0].fareRaw).toBe("12000");
    expect(t.rows[0].mealRaw).toBe("25000");
    expect(t.rows[0].cutRaw).toBe("0");
    expect(t.rows[0].settledRaw).toBe("2026-12-05");
  });
  it("영문 머리글을 읽는다", () => {
    const t = parseTable("No,Traveller,Unit,Destination,Purpose,Order no,From,To,Fare,Lodging,Per diem,Meals,Deduction,Settled,Proof,Note\n1,Kim,Admin,Seoul,Meeting,2026-001,2026-12-01 09:00,2026-12-01 18:00,12000,0,25000,25000,0,2026-12-05,Receipt,");
    expect(t.ok).toBe(true);
    expect(t.rows[0].nameRaw).toBe("Kim");
    expect(t.rows[0].purposeRaw).toBe("Meeting");
  });
  it("성명·운임·출발이 모두 없으면 header", () => {
    expect(parseTable("가,나,다\n1,2,3").error).toBe("header");
  });
  it("빈 입력은 empty, 머리글만 있어도 empty", () => {
    expect(parseTable("").error).toBe("empty");
    expect(parseTable(HEAD).error).toBe("empty");
  });
});

describe("값 해석", () => {
  it("금액을 읽는다", () => {
    expect(parseMoney("12,000원")).toBe(12000);
    expect(parseMoney("₩9,000")).toBe(9000);
    expect(parseMoney("0")).toBe(0);
    expect(parseMoney("없음")).toBe(null);
    expect(parseMoney("")).toBe(null);
  });
  it("날짜와 시각을 읽는다", () => {
    expect(parseDateTime("2026-12-01 09:00")).toMatchObject({ kind: "date", y: 2026, m: 12, d: 1, hh: 9, mm: 0, hasTime: true });
    expect(parseDateTime("2026.12.1 18시")).toMatchObject({ m: 12, d: 1, hh: 18, hasTime: true });
    expect(parseDateTime("2026-12-01").hasTime).toBe(false);
    expect(parseDateTime("없음").kind).toBe("none");
  });
  it("경과 일수를 센다", () => {
    expect(dayDiff(parseDate("2026-12-05"), parseDate("2026-12-01"))).toBe(4);
    expect(tsOf(parseDateTime("2026-12-01 09:00"))).toBeLessThan(tsOf(parseDateTime("2026-12-01 18:00")));
  });
  it("증빙을 알아본다", () => {
    expect(parseProof("영수증")).toBe("yes");
    expect(parseProof("첨부")).toBe("yes");
    expect(parseProof("일부")).toBe("partial");
    expect(parseProof("없음")).toBe("none");
    expect(parseProof("")).toBe("none");
    expect(parseProof("Receipt")).toBe("yes");
  });
});

describe("시간 구간과 기준 금액", () => {
  it("4시간과 8시간에서 나눈다", () => {
    expect(tierOf(3.9)).toBe(0);
    expect(tierOf(4)).toBe(0.5);
    expect(tierOf(7.9)).toBe(0.5);
    expect(tierOf(8)).toBe(1);
    expect(tierOf(null)).toBe(null);
  });
  it("당일 출장은 시간 구간만큼 일비·식비를 센다", () => {
    const full = expectedOf({ fromRaw: "2026-12-01 09:00", toRaw: "2026-12-01 18:00" });
    expect(full).toMatchObject({ ok: true, nights: 0, days: 1, daily: 25000, meal: 25000, stay: 0 });
    const half = expectedOf({ fromRaw: "2026-12-01 10:00", toRaw: "2026-12-01 15:00" });
    expect(half).toMatchObject({ daily: 12500, meal: 12500 });
    const short = expectedOf({ fromRaw: "2026-12-01 10:00", toRaw: "2026-12-01 13:00" });
    expect(short).toMatchObject({ daily: 0, meal: 0 });
  });
  it("1박 이상은 밤 수와 낮 수로 센다", () => {
    const r = expectedOf({ fromRaw: "2026-12-01 08:00", toRaw: "2026-12-03 17:00" });
    expect(r).toMatchObject({ ok: true, nights: 2, days: 3, daily: 75000, meal: 75000, stay: 200000 });
  });
  it("시각이 없으면 당일은 셀 수 없다", () => {
    expect(expectedOf({ fromRaw: "2026-12-01", toRaw: "2026-12-01" })).toMatchObject({ ok: false, reason: "hours" });
  });
  it("귀임이 이르면 뒤바뀐 것으로 본다", () => {
    expect(expectedOf({ fromRaw: "2026-12-01 18:00", toRaw: "2026-12-01 09:00" })).toMatchObject({ ok: false, reason: "reverse" });
  });
  it("단가를 바꾸면 기준 금액이 바뀐다", () => {
    const r = expectedOf({ fromRaw: "2026-12-01 09:00", toRaw: "2026-12-01 18:00" }, { ...RATES, daily: 30000 });
    expect(r.daily).toBe(30000);
  });
});

describe("행 판정", () => {
  it("갖춘 당일 출장은 100점", () => {
    const r = one({});
    expect(r.score).toBe(100);
    expect(r.findings.length).toBe(0);
    expect(rowVerdict(r.rows[0])).toBe("clear");
  });
  it("명령번호가 없으면 높음", () => {
    expect(finding(one({ order: "" }), "order_missing").severity).toBe("high");
  });
  it("목적·출장지·소속이 없으면 보통·보통·낮음", () => {
    expect(finding(one({ purpose: "" }), "purpose_missing").severity).toBe("med");
    expect(finding(one({ dest: "" }), "dest_missing").severity).toBe("med");
    expect(finding(one({ unit: "" }), "unit_missing").severity).toBe("low");
  });
  it("출발·귀임이 없으면 높음", () => {
    expect(finding(one({ from: "", to: "" }), "time_missing").severity).toBe("high");
  });
  it("귀임이 이르면 높음", () => {
    expect(finding(one({ from: "2026-12-01 18:00", to: "2026-12-01 09:00" }), "time_reverse").severity).toBe("high");
  });
  it("시각 없이 날짜만 있으면 낮음", () => {
    expect(finding(one({ from: "2026-12-01", to: "2026-12-01" }), "time_rough").severity).toBe("low");
  });
  it("운임이 비면 높음, 0원이면 낮음, 음수면 높음", () => {
    expect(finding(one({ fare: "" }), "fare_missing").severity).toBe("high");
    expect(finding(one({ fare: "0" }), "fare_zero").severity).toBe("low");
    expect(finding(one({ fare: "-5000" }), "fare_odd").severity).toBe("high");
  });
  it("증빙이 없으면 보통, 일부면 낮음", () => {
    expect(finding(one({ proof: "" }), "proof_missing").severity).toBe("med");
    expect(finding(one({ proof: "일부" }), "proof_partial").severity).toBe("low");
  });
  it("5시간인데 전액을 청구하면 과다(높음)", () => {
    const r = one({ from: "2026-12-01 10:00", to: "2026-12-01 15:00" });
    expect(finding(r, "pay_over").severity).toBe("high");
    expect(finding(r, "pay_over").data.diff).toBe(25000);
    expect(rowVerdict(r.rows[0])).toBe("pay");
  });
  it("기준보다 적게 청구하면 미달(낮음)", () => {
    const r = one({ meal: "12500" });
    expect(finding(r, "pay_under").severity).toBe("low");
    expect(finding(r, "pay_under").data.diff).toBe(12500);
  });
  it("감액을 반영한다", () => {
    const r = one({ meal: "15000", cut: "10000" });
    expect(r.findings.length).toBe(0);
  });
  it("1박 이상인데 숙박비가 없으면 높음", () => {
    const r = one({ to: "2026-12-02 17:00", daily: "50000", meal: "50000" });
    expect(finding(r, "stay_missing").severity).toBe("high");
  });
  it("숙박 상한을 넘으면 보통", () => {
    const r = one({ to: "2026-12-02 17:00", stay: "130000", daily: "50000", meal: "50000" });
    expect(finding(r, "stay_cap").severity).toBe("med");
    expect(finding(r, "stay_cap").data.over).toBe(30000);
  });
  it("당일 출장에 숙박비가 붙으면 보통", () => {
    expect(finding(one({ stay: "30000" }), "stay_not_needed").severity).toBe("med");
  });
  it("정산일이 없으면 보통, 기한을 넘기면 보통, 귀임 전이면 높음", () => {
    expect(finding(one({ settled: "" }), "settle_missing").severity).toBe("med");
    expect(finding(one({ settled: "2027-01-20" }), "settle_late").severity).toBe("med");
    expect(finding(one({ settled: "2026-11-20" }), "settle_before").severity).toBe("high");
  });
  it("같은 명령번호를 두 번 쓰면 보통", () => {
    const r = analyze(`${HEAD}\n${line({ from: "2026-12-01 09:00", to: "2026-12-01 18:00" })}\n${line({ no: "2", dest: "부산", from: "2026-12-05 09:00", to: "2026-12-05 18:00", settled: "2026-12-08" })}`);
    expect(finding(r, "dup_order").severity).toBe("med");
    expect(finding(r, "dup_order").rows).toEqual([1, 2]);
  });
  it("같은 사람의 기간이 겹치면 두 행 모두 높음", () => {
    const r = analyze(`${HEAD}\n${line({})}\n${line({ no: "2", dest: "부산", from: "2026-12-01 13:00", to: "2026-12-01 17:00", daily: "12500", meal: "12500", order: "2026-002" })}`);
    const f = finding(r, "period_overlap");
    expect(f.severity).toBe("high");
    expect(f.rows).toEqual([1, 2]);
    expect(r.stats.overlaps).toBe(1);
  });
  it("다른 사람의 같은 날 출장은 겹침이 아니다", () => {
    const r = analyze(`${HEAD}\n${line({})}\n${line({ no: "2", name: "박정우", order: "2026-002" })}`);
    expect(codes(r)).not.toContain("period_overlap");
  });
});

describe("단가 입력", () => {
  it("단가를 올리면 기준 금액과 초과액이 함께 바뀐다", () => {
    const r1 = analyze(SAMPLE_BAD_KO);
    const r2 = analyze(SAMPLE_BAD_KO, { ...RATES, daily: 30000, meal: 30000 });
    expect(r2.stats.expected).toBeGreaterThan(r1.stats.expected);
    expect(r2.rates.daily).toBe(30000);
    const row1 = one({}, { ...RATES, daily: 30000 });
    expect(row1.rowScore[0].expected).toBe(67000);
    expect(row1.rowScore[0].gap).toBe(-5000);
    expect(finding(row1, "pay_under").severity).toBe("low");
  });
  it("잘못된 단가는 기본값으로 되돌린다", () => {
    const c = classifyRow(parseTable(`${HEAD}\n${line({})}`).rows[0], { ...RATES, daily: 0 });
    expect(c.exp.daily).toBe(0);
  });
});

describe("표본 수치", () => {
  it("표본 대장은 81.0 B · 지적 15건", () => {
    const r = analyze(SAMPLE_BAD_KO);
    expect(r.ok).toBe(true);
    expect(r.score).toBe(81);
    expect(r.grade).toBe("B");
    expect(r.findings.length).toBe(15);
    expect(r.stats.rows).toBe(12);
  });
  it("표본의 심각도는 높음 5 · 보통 7 · 낮음 3", () => {
    const r = analyze(SAMPLE_BAD_KO);
    expect(r.stats.highCount).toBe(5);
    expect(r.stats.medCount).toBe(7);
    expect(r.stats.lowCount).toBe(3);
  });
  it("표본 금액 — 청구 1,646,000 · 기준 1,480,000 · 초과 135,000", () => {
    const r = analyze(SAMPLE_BAD_KO);
    expect(r.stats.claimed).toBe(1646000);
    expect(r.stats.expected).toBe(1480000);
    expect(r.stats.excess).toBe(135000);
    expect(r.stats.overPay).toBe(3);
  });
  it("표본 통계 — 1박 3건 · 기한 초과 2 · 증빙 없음 1 · 겹침 1", () => {
    const r = analyze(SAMPLE_BAD_KO);
    expect(r.stats.multiDay).toBe(3);
    expect(r.stats.nights).toBe(5);
    expect(r.stats.late).toBe(2);
    expect(r.stats.missingProof).toBe(1);
    expect(r.stats.missingOrder).toBe(1);
    expect(r.stats.unsettled).toBe(1);
    expect(r.stats.overlaps).toBe(1);
    expect(r.stats.people).toBe(10);
    expect(r.stats.avgRow).toBe(91.8);
  });
  it("갖춘 표본은 100.0 A+ · 지적 0", () => {
    const r = analyze(SAMPLE_CLEAN_KO);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("A+");
    expect(r.findings.length).toBe(0);
    expect(r.stats.excess).toBe(0);
    expect(r.stats.claimed).toBe(r.stats.expected);
  });
  it("영문 표본도 같은 수치", () => {
    const bad = analyze(SAMPLE_BAD_EN);
    const clean = analyze(SAMPLE_CLEAN_EN);
    expect(bad.score).toBe(81);
    expect(bad.findings.length).toBe(15);
    expect(clean.score).toBe(100);
    expect(clean.findings.length).toBe(0);
  });
  it("여덟 신호의 배점 합은 100", () => {
    expect(AXES.reduce((s, a) => s + a.max, 0)).toBe(100);
    expect(AXES.length).toBe(8);
  });
  it("등급과 구간", () => {
    expect(gradeOf(95)).toBe("A+");
    expect(gradeOf(85)).toBe("A");
    expect(gradeOf(75)).toBe("B");
    expect(gradeOf(60)).toBe("C");
    expect(gradeOf(59.9)).toBe("D");
    expect(bandOf(90)).toBe("ready");
    expect(bandOf(70)).toBe("partial");
    expect(bandOf(69.9)).toBe("poor");
  });
  it("버전·기준일·기본 단가", () => {
    expect(VERSION).toBe("1.0.0");
    expect(RULE_DATE).toBe("2026-12-10");
    expect(RATES).toEqual({ daily: 25000, meal: 25000, stay: 100000, settleDays: 30 });
  });
});

describe("내보내기", () => {
  it("CSV 머리글과 행 수", () => {
    const csv = toCsv(analyze(SAMPLE_BAD_KO), "ko");
    const lines = csv.trim().split("\n");
    expect(lines[0]).toContain("명령번호");
    expect(lines[0]).toContain("행 점수");
    expect(lines.length).toBe(13);
  });
  it("영문 CSV 머리글", () => {
    const csv = toCsv(analyze(SAMPLE_BAD_EN), "en");
    expect(csv.split("\n")[0]).toContain("Traveller");
    expect(csv.split("\n")[0]).toContain("Row score");
  });
  it("쉼표가 든 값은 따옴표로 감싼다", () => {
    const r = analyze(`${HEAD}\n1,"김도현, 관리과",관리과,서울,협의,2026-001,2026-12-01 09:00,2026-12-01 18:00,12000,0,25000,25000,0,2026-12-05,영수증,`);
    expect(toCsv(r, "ko")).toContain('"김도현, 관리과"');
  });
  it("행마다 청구·기준·차이를 적는다", () => {
    const csv = toCsv(analyze(SAMPLE_BAD_KO), "ko");
    expect(csv.split("\n")[0]).toContain("청구 합계");
    expect(csv).toContain("74000,49000,25000");
  });
});

describe("경계", () => {
  it("한 행만 있어도 판정한다", () => {
    const r = one({});
    expect(r.rowScore.length).toBe(1);
    expect(r.stats.avgRow).toBe(100);
  });
  it("classifyRow가 청구 합계와 기준 금액을 낸다", () => {
    const c = classifyRow(parseTable(`${HEAD}\n${line({})}`).rows[0]);
    expect(c.claim).toBe(62000);
    expect(c.expectedTotal).toBe(62000);
    expect(c.exp.tier).toBe(1);
  });
  it("행 점수에 판정과 신호 플래그가 붙는다", () => {
    const r = one({ order: "" });
    expect(r.rowScore[0].verdict).toBe("order");
    expect(r.rowScore[0].flags.order).toBe(true);
    expect(r.rowScore[0].flags.pay).toBe(false);
  });
  it("금액이 큰 과다 청구를 차이로 남긴다", () => {
    const r = analyze(`${HEAD}\n${line({ from: "2026-12-01 10:00", to: "2026-12-01 15:00", daily: "50000", meal: "50000" })}`);
    expect(r.rowScore[0].gap).toBe(75000);
    expect(r.stats.excess).toBe(75000);
  });
});
