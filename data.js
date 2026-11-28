/**
 * [실습3] 가상의 동네 카페 매출 데이터 (30일 / 메뉴 5종)
 * - 실제 카페명, 상호, 영업 데이터를 사용하지 않은 100% 가상 데이터입니다.
 * - 모든 계산(일별 매출 합계, 메뉴별 누적 판매량, 요일별 평균 매출, 통계 카드)은 chart.js에서 처리됩니다.
 * - 메뉴 단가(CAFE_MENU.price) 또는 일별 판매 수량(DAILY_SALES.quantities)을 수정하면
 *   새로고침 시 모든 차트, 표, 핵심 통계 카드가 자동으로 연동 갱신됩니다.
 */

const CAFE_INFO = {
  name: "달빛모퉁이 로스터리",
  subtitle: "가상 동네 카페 · 30일 영업 분석 대시보드",
  periodLabel: "2026.10.01 ~ 2026.10.30 (30일)"
};

const CAFE_MENU = [
  {
    id: "americano",
    name: "아메리카노",
    price: 4500,
    color: "rgba(56, 189, 248, 0.85)",
    borderColor: "#38bdf8"
  },
  {
    id: "cafeLatte",
    name: "카페라떼",
    price: 5000,
    color: "rgba(251, 191, 36, 0.85)",
    borderColor: "#fbbf24"
  },
  {
    id: "vanillaLatte",
    name: "바닐라 빈 라떼",
    price: 5500,
    color: "rgba(167, 139, 250, 0.85)",
    borderColor: "#a78bfa"
  },
  {
    id: "matchaLatte",
    name: "제주 말차 라떼",
    price: 5800,
    color: "rgba(52, 211, 153, 0.85)",
    borderColor: "#34d399"
  },
  {
    id: "croffle",
    name: "버터 크로플",
    price: 6200,
    color: "rgba(251, 113, 133, 0.85)",
    borderColor: "#fb7185"
  }
];

// 2026년 10월 1일(목) ~ 10월 30일(금) 총 30일간 메뉴별 일별 판매 수량
// 주말(토/일)에는 평일 대비 방문객 증가로 자연스럽게 판매 수량과 매출이 높게 형성됨
const DAILY_SALES = [
  // 1주차
  { date: "2026-10-01", quantities: { americano: 42, cafeLatte: 26, vanillaLatte: 15, matchaLatte: 11, croffle: 14 } }, // 목
  { date: "2026-10-02", quantities: { americano: 48, cafeLatte: 31, vanillaLatte: 19, matchaLatte: 14, croffle: 18 } }, // 금
  { date: "2026-10-03", quantities: { americano: 68, cafeLatte: 46, vanillaLatte: 29, matchaLatte: 22, croffle: 31 } }, // 토 (주말 상승)
  { date: "2026-10-04", quantities: { americano: 64, cafeLatte: 43, vanillaLatte: 27, matchaLatte: 20, croffle: 29 } }, // 일 (주말 상승)

  // 2주차
  { date: "2026-10-05", quantities: { americano: 36, cafeLatte: 22, vanillaLatte: 12, matchaLatte: 9,  croffle: 11 } }, // 월
  { date: "2026-10-06", quantities: { americano: 39, cafeLatte: 24, vanillaLatte: 14, matchaLatte: 10, croffle: 12 } }, // 화
  { date: "2026-10-07", quantities: { americano: 41, cafeLatte: 25, vanillaLatte: 15, matchaLatte: 12, croffle: 13 } }, // 수
  { date: "2026-10-08", quantities: { americano: 44, cafeLatte: 28, vanillaLatte: 16, matchaLatte: 13, croffle: 15 } }, // 목
  { date: "2026-10-09", quantities: { americano: 53, cafeLatte: 34, vanillaLatte: 21, matchaLatte: 16, croffle: 21 } }, // 금
  { date: "2026-10-10", quantities: { americano: 72, cafeLatte: 49, vanillaLatte: 32, matchaLatte: 24, croffle: 34 } }, // 토 (주말 상승)
  { date: "2026-10-11", quantities: { americano: 66, cafeLatte: 45, vanillaLatte: 28, matchaLatte: 21, croffle: 30 } }, // 일 (주말 상승)

  // 3주차
  { date: "2026-10-12", quantities: { americano: 38, cafeLatte: 23, vanillaLatte: 13, matchaLatte: 10, croffle: 10 } }, // 월
  { date: "2026-10-13", quantities: { americano: 40, cafeLatte: 25, vanillaLatte: 14, matchaLatte: 11, croffle: 13 } }, // 화
  { date: "2026-10-14", quantities: { americano: 43, cafeLatte: 27, vanillaLatte: 16, matchaLatte: 12, croffle: 14 } }, // 수
  { date: "2026-10-15", quantities: { americano: 45, cafeLatte: 29, vanillaLatte: 17, matchaLatte: 13, croffle: 16 } }, // 목
  { date: "2026-10-16", quantities: { americano: 51, cafeLatte: 33, vanillaLatte: 20, matchaLatte: 15, croffle: 19 } }, // 금
  { date: "2026-10-17", quantities: { americano: 76, cafeLatte: 52, vanillaLatte: 35, matchaLatte: 26, croffle: 38 } }, // 토 (단일 일 최고 매출 예상)
  { date: "2026-10-18", quantities: { americano: 70, cafeLatte: 47, vanillaLatte: 30, matchaLatte: 23, croffle: 33 } }, // 일 (주말 상승)

  // 4주차
  { date: "2026-10-19", quantities: { americano: 37, cafeLatte: 21, vanillaLatte: 12, matchaLatte: 9,  croffle: 11 } }, // 월
  { date: "2026-10-20", quantities: { americano: 42, cafeLatte: 26, vanillaLatte: 15, matchaLatte: 11, croffle: 13 } }, // 화
  { date: "2026-10-21", quantities: { americano: 44, cafeLatte: 28, vanillaLatte: 17, matchaLatte: 13, croffle: 15 } }, // 수
  { date: "2026-10-22", quantities: { americano: 46, cafeLatte: 30, vanillaLatte: 18, matchaLatte: 14, croffle: 16 } }, // 목
  { date: "2026-10-23", quantities: { americano: 54, cafeLatte: 36, vanillaLatte: 22, matchaLatte: 17, croffle: 22 } }, // 금
  { date: "2026-10-24", quantities: { americano: 74, cafeLatte: 50, vanillaLatte: 33, matchaLatte: 25, croffle: 35 } }, // 토 (주말 상승)
  { date: "2026-10-25", quantities: { americano: 69, cafeLatte: 46, vanillaLatte: 29, matchaLatte: 22, croffle: 32 } }, // 일 (주말 상승)

  // 5주차
  { date: "2026-10-26", quantities: { americano: 39, cafeLatte: 24, vanillaLatte: 13, matchaLatte: 10, croffle: 12 } }, // 월
  { date: "2026-10-27", quantities: { americano: 41, cafeLatte: 26, vanillaLatte: 15, matchaLatte: 12, croffle: 14 } }, // 화
  { date: "2026-10-28", quantities: { americano: 45, cafeLatte: 29, vanillaLatte: 17, matchaLatte: 13, croffle: 15 } }, // 수
  { date: "2026-10-29", quantities: { americano: 47, cafeLatte: 30, vanillaLatte: 18, matchaLatte: 14, croffle: 17 } }, // 목
  { date: "2026-10-30", quantities: { americano: 56, cafeLatte: 37, vanillaLatte: 23, matchaLatte: 18, croffle: 23 } }  // 금
];
