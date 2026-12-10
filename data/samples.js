/* 표본 — 가상 기관(한빛기록관)의 가상 출장·여비 정산 대장입니다.
   이름·금액은 표본을 위해 지어낸 값이며 실존 인물·기관과 관계가 없습니다.
   기준일은 2026-12-10, 단가는 일비 25,000원·식비 25,000원·숙박 상한 100,000원(예시)입니다. */

const COLS = [
  "no", "name", "unit", "dest", "purpose", "order", "from", "to", "fare", "stay", "daily", "meal", "cut", "settled", "proof", "note",
];

const HEAD_KO = "연번,성명,소속,출장지,목적,명령번호,출발일시,귀임일시,운임,숙박비,일비,식비,감액,정산일,증빙,비고";
const HEAD_EN = "No,Traveller,Unit,Destination,Purpose,Order no,From,To,Fare,Lodging,Per diem,Meals,Deduction,Settled,Proof,Note";

const base = {
  no: "", name: "", unit: "", dest: "", purpose: "", order: "", from: "", to: "", fare: "", stay: "",
  daily: "", meal: "", cut: "", settled: "", proof: "", note: "",
};

function build(head, rows) {
  const lines = [head];
  for (const r of rows) {
    const v = { ...base, ...r };
    lines.push(COLS.map((k) => String(v[k] == null ? "" : v[k]).replace(/,/g, "·")).join(","));
  }
  return lines.join("\n") + "\n";
}

const NAME_EN = {
  김도현: "Kim Do-hyun", 박정우: "Park Jung-woo", 정하늘: "Jung Ha-neul", 윤가람: "Yun Ga-ram",
  최민서: "Choi Min-seo", 오세훈: "Oh Se-hun", 김지훈: "Kim Ji-hun", 한지우: "Han Ji-woo",
  이서윤: "Lee Seo-yun", 최지훈: "Choi Ji-hun", "": "",
};
const UNIT_EN = {
  관리과: "Admin Division", 보존과학과: "Preservation Science", 운영지원과: "Operations Support",
  전시과: "Exhibition Division", "": "",
};
const DEST_EN = {
  국립중앙도서관: "National Library of Korea", "부산 기록관": "Busan Archives", "대전 보존센터": "Daejeon Preservation Centre",
  광주: "Gwangju", "서울 본원": "Head Office, Seoul", 국립민속박물관: "National Folk Museum", 대구: "Daegu",
  인천: "Incheon", 제주: "Jeju", 수원: "Suwon", 강릉: "Gangneung", 대전: "Daejeon", "": "",
};
const PURPOSE_EN = {
  "기록물 이관 협의": "transfer agreement", "재난대응 점검": "disaster readiness check", "훈증 자문": "fumigation advice",
  "서고 이전 지원": "stack move support", "예산 협의": "budget meeting", "전시 협의": "exhibition meeting",
  "순회전 준비": "touring show preparation", "물품 인수": "supplies handover", "기록관리 교육 지원": "records training support",
  "현장 점검": "site inspection", "평가 협의": "appraisal meeting", "재난 점검": "disaster check", "": "",
};
const PROOF_EN = { 영수증: "Receipt", 일부: "Partial", 첨부: "Attached", "": "" };
const NOTE_EN = [
  [/정상/g, "normal"], [/식비 적게 청구/g, "meals under-claimed"], [/반나절인데 전액/g, "half day, full rate"],
  [/자차·증빙 없음/g, "own car, no receipt"], [/명령번호·정산일 없음/g, "no order no, no settlement"],
  [/숙박 상한 초과/g, "over lodging cap"], [/4시간인데 전액/g, "four hours, full rate"],
  [/출발·귀임 뒤바뀜/g, "from and to reversed"], [/숙박 없음·정산 늦음/g, "no lodging, settled late"],
  [/당일인데 숙박 청구/g, "lodging claimed on a day trip"], [/같은 날 겹침·명령 중복/g, "overlaps, duplicate order"],
  [/자차/g, "own car"], [/이관/g, "transfer"], [/협의/g, "meeting"], [/점검/g, "check"],
];

function toEn(rows) {
  return rows.map((r) => {
    let note = r.note || "";
    for (const [re, to] of NOTE_EN) note = note.replace(re, to);
    return {
      ...r,
      name: NAME_EN[r.name] ?? r.name,
      unit: UNIT_EN[r.unit] ?? r.unit,
      dest: DEST_EN[r.dest] ?? r.dest,
      purpose: PURPOSE_EN[r.purpose] ?? r.purpose,
      proof: PROOF_EN[r.proof] ?? r.proof,
      note,
    };
  });
}

const BAD = [
  { no: "1", name: "김도현", unit: "관리과", dest: "국립중앙도서관", purpose: "기록물 이관 협의", order: "2026-114", from: "2026-11-03 09:00", to: "2026-11-03 18:00", fare: "12000", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "2026-11-10", proof: "영수증", note: "정상" },
  { no: "2", name: "박정우", unit: "관리과", dest: "부산 기록관", purpose: "재난대응 점검", order: "2026-118", from: "2026-11-10 08:00", to: "2026-11-12 17:00", fare: "98000", stay: "180000", daily: "75000", meal: "50000", cut: "0", settled: "2026-11-20", proof: "영수증", note: "식비 적게 청구" },
  { no: "3", name: "정하늘", unit: "보존과학과", dest: "대전 보존센터", purpose: "훈증 자문", order: "2026-121", from: "2026-10-20 10:00", to: "2026-10-20 15:00", fare: "24000", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "2026-12-05", proof: "영수증", note: "반나절인데 전액" },
  { no: "4", name: "윤가람", unit: "보존과학과", dest: "광주", purpose: "서고 이전 지원", order: "2026-125", from: "2026-11-17 07:00", to: "2026-11-17 20:00", fare: "0", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "2026-11-24", proof: "", note: "자차·증빙 없음" },
  { no: "5", name: "최민서", unit: "운영지원과", dest: "서울 본원", purpose: "예산 협의", order: "", from: "2026-11-20 09:00", to: "2026-11-20 18:00", fare: "9000", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "", proof: "첨부", note: "명령번호·정산일 없음" },
  { no: "6", name: "오세훈", unit: "전시과", dest: "국립민속박물관", purpose: "전시 협의", order: "2026-130", from: "2026-11-24 09:00", to: "2026-11-25 18:00", fare: "18000", stay: "130000", daily: "50000", meal: "50000", cut: "0", settled: "2026-12-02", proof: "영수증", note: "숙박 상한 초과" },
  { no: "7", name: "김지훈", unit: "전시과", dest: "대구", purpose: "순회전 준비", order: "2026-133", from: "2026-11-26 13:00", to: "2026-11-26 17:00", fare: "46000", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "2026-11-30", proof: "영수증", note: "4시간인데 전액" },
  { no: "8", name: "한지우", unit: "운영지원과", dest: "인천", purpose: "물품 인수", order: "2026-136", from: "2026-12-01 18:00", to: "2026-12-01 09:00", fare: "6000", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "2026-12-05", proof: "영수증", note: "출발·귀임 뒤바뀜" },
  { no: "9", name: "이서윤", unit: "운영지원과", dest: "제주", purpose: "기록관리 교육 지원", order: "2026-140", from: "2026-12-02 07:00", to: "2026-12-04 19:00", fare: "210000", stay: "0", daily: "75000", meal: "75000", cut: "0", settled: "2027-01-10", proof: "영수증", note: "숙박 없음·정산 늦음" },
  { no: "10", name: "최지훈", unit: "보존과학과", dest: "수원", purpose: "현장 점검", order: "2026-145", from: "2026-12-03 09:00", to: "2026-12-03 18:00", fare: "8000", stay: "30000", daily: "25000", meal: "25000", cut: "0", settled: "2026-12-08", proof: "일부", note: "당일인데 숙박 청구" },
  { no: "11", name: "김도현", unit: "관리과", dest: "대전", purpose: "평가 협의", order: "2026-114", from: "2026-11-03 13:00", to: "2026-11-03 17:00", fare: "32000", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "2026-11-10", proof: "영수증", note: "같은 날 겹침·명령 중복" },
  { no: "12", name: "박정우", unit: "관리과", dest: "강릉", purpose: "", order: "2026-150", from: "2026-12-05 09:00", to: "2026-12-05 18:00", fare: "28000", stay: "0", daily: "15000", meal: "25000", cut: "10000", settled: "2026-12-09", proof: "영수증", note: "" },
];

const CLEAN = [
  { no: "1", name: "김도현", unit: "관리과", dest: "국립중앙도서관", purpose: "기록물 이관 협의", order: "2026-201", from: "2026-12-01 09:00", to: "2026-12-01 18:00", fare: "12000", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "2026-12-05", proof: "영수증", note: "당일" },
  { no: "2", name: "박정우", unit: "관리과", dest: "부산 기록관", purpose: "재난대응 점검", order: "2026-202", from: "2026-12-02 08:00", to: "2026-12-03 17:00", fare: "98000", stay: "90000", daily: "50000", meal: "50000", cut: "0", settled: "2026-12-08", proof: "영수증", note: "1박 2일" },
  { no: "3", name: "정하늘", unit: "보존과학과", dest: "대전 보존센터", purpose: "훈증 자문", order: "2026-203", from: "2026-12-02 10:00", to: "2026-12-02 15:00", fare: "24000", stay: "0", daily: "12500", meal: "12500", cut: "0", settled: "2026-12-06", proof: "영수증", note: "4시간 이상" },
  { no: "4", name: "윤가람", unit: "보존과학과", dest: "광주", purpose: "서고 이전 지원", order: "2026-204", from: "2026-12-03 07:00", to: "2026-12-03 20:00", fare: "46000", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "2026-12-09", proof: "영수증", note: "8시간 이상" },
  { no: "5", name: "최민서", unit: "운영지원과", dest: "서울 본원", purpose: "예산 협의", order: "2026-205", from: "2026-12-04 09:00", to: "2026-12-04 18:00", fare: "9000", stay: "0", daily: "25000", meal: "25000", cut: "0", settled: "2026-12-08", proof: "영수증", note: "" },
  { no: "6", name: "오세훈", unit: "전시과", dest: "국립민속박물관", purpose: "전시 협의", order: "2026-206", from: "2026-12-07 09:00", to: "2026-12-08 18:00", fare: "18000", stay: "100000", daily: "50000", meal: "50000", cut: "0", settled: "2026-12-10", proof: "영수증", note: "상한 안" },
  { no: "7", name: "김지훈", unit: "전시과", dest: "대구", purpose: "순회전 준비", order: "2026-207", from: "2026-12-08 13:00", to: "2026-12-08 17:00", fare: "46000", stay: "0", daily: "12500", meal: "12500", cut: "0", settled: "2026-12-10", proof: "영수증", note: "4시간" },
  { no: "8", name: "한지우", unit: "운영지원과", dest: "제주", purpose: "기록관리 교육 지원", order: "2026-208", from: "2026-12-09 07:00", to: "2026-12-10 19:00", fare: "210000", stay: "100000", daily: "50000", meal: "50000", cut: "0", settled: "2026-12-20", proof: "영수증", note: "1박" },
];

export const SAMPLE_BAD_KO = build(HEAD_KO, BAD);
export const SAMPLE_CLEAN_KO = build(HEAD_KO, CLEAN);
export const SAMPLE_BAD_EN = build(HEAD_EN, toEn(BAD));
export const SAMPLE_CLEAN_EN = build(HEAD_EN, toEn(CLEAN));

export function sample(kind, lang = "ko") {
  const en = lang === "en";
  if (kind === "clean") return en ? SAMPLE_CLEAN_EN : SAMPLE_CLEAN_KO;
  return en ? SAMPLE_BAD_EN : SAMPLE_BAD_KO;
}
