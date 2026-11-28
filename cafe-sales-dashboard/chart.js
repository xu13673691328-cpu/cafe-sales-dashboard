/**
 * [실습3] 카페 매출 대시보드 계산 및 차트 렌더링 로직 (chart.js)
 * - 모든 데이터 집계, 통계 계산, 표 생성, Chart.js 시각화를 이 파일에서 처리합니다.
 * - data.js의 데이터를 수정하면 페이지 로드 시 자동으로 모든 요소가 갱신됩니다.
 */

(function () {
  "use strict";

  const DAY_NAMES = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
  const SHORT_DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];
  // 표 출력 순서: 월요일 ~ 일요일
  const WEEKDAY_DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

  let dailyLineChartInstance = null;
  let menuBarChartInstance = null;

  /**
   * YYYY-MM-DD 문자열을 타임존 오차 없이 로컬 Date 객체로 변환
   */
  function parseLocalDate(dateStr) {
    const [year, month, day] = dateStr.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  /**
   * 한국 로케일 숫자 포맷 (천 단위 콤마)
   */
  function formatNumber(value) {
    return Math.round(value).toLocaleString("ko-KR");
  }

  /**
   * 한국 통화 형식 포맷 (천 단위 콤마 + 원)
   */
  function formatCurrency(value) {
    return `${Math.round(value).toLocaleString("ko-KR")}원`;
  }

  /**
   * data.js 원천 데이터를 기반으로 모든 통계 및 차트용 데이터를 계산
   */
  function calculateDashboardMetrics(menuList, dailySales) {
    const menuMap = new Map();
    const menuTotals = menuList.map((menu) => {
      const entry = {
        id: menu.id,
        name: menu.name,
        price: menu.price,
        color: menu.color,
        borderColor: menu.borderColor,
        totalQty: 0,
        totalRevenue: 0
      };
      menuMap.set(menu.id, entry);
      return entry;
    });

    const weekdayBuckets = Array.from({ length: 7 }, (_, idx) => ({
      dayIndex: idx,
      dayName: DAY_NAMES[idx],
      isWeekend: idx === 0 || idx === 6,
      totalRevenue: 0,
      dayCount: 0
    }));

    let grandTotalRevenue = 0;
    let grandTotalQty = 0;
    let peakDay = null;
    let weekdaySum = 0;
    let weekdayDays = 0;
    let weekendSum = 0;
    let weekendDays = 0;

    const dailyRecords = dailySales.map((record) => {
      const dateObj = parseLocalDate(record.date);
      const dayIndex = dateObj.getDay();
      const shortDay = SHORT_DAY_NAMES[dayIndex];
      const isWeekend = dayIndex === 0 || dayIndex === 6;

      const monthStr = String(dateObj.getMonth() + 1).padStart(2, "0");
      const dayStr = String(dateObj.getDate()).padStart(2, "0");

      let dailyQty = 0;
      let dailyRevenue = 0;

      menuList.forEach((menu) => {
        const qty = Number((record.quantities && record.quantities[menu.id]) || 0);
        const itemRevenue = qty * menu.price;

        dailyQty += qty;
        dailyRevenue += itemRevenue;

        const menuStat = menuMap.get(menu.id);
        menuStat.totalQty += qty;
        menuStat.totalRevenue += itemRevenue;
      });

      grandTotalRevenue += dailyRevenue;
      grandTotalQty += dailyQty;

      weekdayBuckets[dayIndex].totalRevenue += dailyRevenue;
      weekdayBuckets[dayIndex].dayCount += 1;

      if (isWeekend) {
        weekendSum += dailyRevenue;
        weekendDays += 1;
      } else {
        weekdaySum += dailyRevenue;
        weekdayDays += 1;
      }

      const processedRecord = {
        date: record.date,
        shortLabel: `${monthStr}/${dayStr}(${shortDay})`,
        fullDateLabel: `${dateObj.getFullYear()}년 ${monthStr}월 ${dayStr}일 (${shortDay})`,
        dayIndex,
        dayName: DAY_NAMES[dayIndex],
        isWeekend,
        totalQty: dailyQty,
        totalRevenue: dailyRevenue
      };

      if (!peakDay || dailyRevenue > peakDay.totalRevenue) {
        peakDay = processedRecord;
      }

      return processedRecord;
    });

    const totalDays = dailyRecords.length;
    const dailyAverageRevenue = totalDays > 0 ? grandTotalRevenue / totalDays : 0;
    const weekdayAverageRevenue = weekdayDays > 0 ? weekdaySum / weekdayDays : 0;
    const weekendAverageRevenue = weekendDays > 0 ? weekendSum / weekendDays : 0;
    const weekendLiftPercent =
      weekdayAverageRevenue > 0
        ? ((weekendAverageRevenue - weekdayAverageRevenue) / weekdayAverageRevenue) * 100
        : 0;

    const weekdayStats = WEEKDAY_DISPLAY_ORDER.map((idx) => {
      const bucket = weekdayBuckets[idx];
      return {
        dayIndex: bucket.dayIndex,
        dayName: bucket.dayName,
        isWeekend: bucket.isWeekend,
        dayCount: bucket.dayCount,
        totalRevenue: bucket.totalRevenue,
        averageRevenue: bucket.dayCount > 0 ? bucket.totalRevenue / bucket.dayCount : 0
      };
    });

    return {
      totalDays,
      grandTotalRevenue,
      grandTotalQty,
      dailyAverageRevenue,
      peakDay,
      weekdayAverageRevenue,
      weekendAverageRevenue,
      weekendLiftPercent,
      dailyRecords,
      menuTotals,
      weekdayStats
    };
  }

  /**
   * 상단 헤더 및 핵심 통계 카드 4개 업데이트
   */
  function renderSummaryCards(info, metrics) {
    const cafeNameEl = document.getElementById("cafe-name");
    const cafeSubtitleEl = document.getElementById("cafe-subtitle");
    const cafePeriodEl = document.getElementById("cafe-period");

    if (cafeNameEl) cafeNameEl.textContent = info.name;
    if (cafeSubtitleEl) cafeSubtitleEl.textContent = info.subtitle;
    if (cafePeriodEl) cafePeriodEl.textContent = `집계 기간: ${info.periodLabel}`;

    document.getElementById("stat-total-revenue").textContent = formatCurrency(
      metrics.grandTotalRevenue
    );
    document.getElementById("stat-total-revenue-sub").textContent = `메뉴 ${CAFE_MENU.length}종 · ${formatNumber(
      metrics.totalDays
    )}일 누적`;

    document.getElementById("stat-total-count").textContent = `${formatNumber(
      metrics.grandTotalQty
    )}건`;
    const avgItemsPerDay =
      metrics.totalDays > 0 ? metrics.grandTotalQty / metrics.totalDays : 0;
    document.getElementById("stat-total-count-sub").textContent = `일평균 ${formatNumber(
      avgItemsPerDay
    )}건 판매`;

    document.getElementById("stat-daily-avg").textContent = formatCurrency(
      metrics.dailyAverageRevenue
    );
    document.getElementById("stat-daily-avg-sub").textContent = `주말 평균 평일 대비 +${metrics.weekendLiftPercent.toFixed(
      1
    )}%`;

    if (metrics.peakDay) {
      document.getElementById("stat-peak-revenue").textContent = formatCurrency(
        metrics.peakDay.totalRevenue
      );
      document.getElementById(
        "stat-peak-revenue-sub"
      ).textContent = `${metrics.peakDay.fullDateLabel} (${formatNumber(
        metrics.peakDay.totalQty
      )}건)`;
    }
  }

  /**
   * ① 일별 매출 꺾은선 차트 (영역 채우기 + 호버 툴팁 + 주말 포인트 강조)
   */
  function renderDailySalesChart(dailyRecords) {
    const canvas = document.getElementById("dailySalesChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (dailyLineChartInstance) {
      dailyLineChartInstance.destroy();
    }

    const gradient = ctx.createLinearGradient(0, 0, 0, 340);
    gradient.addColorStop(0, "rgba(56, 189, 248, 0.38)");
    gradient.addColorStop(0.65, "rgba(56, 189, 248, 0.10)");
    gradient.addColorStop(1, "rgba(56, 189, 248, 0.0)");

    const labels = dailyRecords.map((d) => d.shortLabel);
    const values = dailyRecords.map((d) => d.totalRevenue);
    const pointColors = dailyRecords.map((d) => (d.isWeekend ? "#fbbf24" : "#38bdf8"));
    const pointRadii = dailyRecords.map((d) => (d.isWeekend ? 5.5 : 3.5));

    dailyLineChartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "일일 총매출 (원)",
            data: values,
            borderColor: "#38bdf8",
            borderWidth: 2.5,
            backgroundColor: gradient,
            fill: true,
            tension: 0.32,
            pointBackgroundColor: pointColors,
            pointBorderColor: "#0f172a",
            pointBorderWidth: 1.5,
            pointRadius: pointRadii,
            pointHoverRadius: 8,
            pointHoverBackgroundColor: pointColors,
            pointHoverBorderColor: "#ffffff",
            pointHoverBorderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "index",
          intersect: false
        },
        plugins: {
          legend: {
            display: true,
            position: "top",
            align: "end",
            labels: {
              color: "#e2e8f0",
              boxWidth: 12,
              boxHeight: 12,
              padding: 16,
              font: {
                size: 12,
                weight: "600"
              }
            }
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            titleColor: "#f8fafc",
            bodyColor: "#e2e8f0",
            borderColor: "rgba(56, 189, 248, 0.45)",
            borderWidth: 1,
            padding: 12,
            cornerRadius: 10,
            displayColors: true,
            callbacks: {
              title: function (items) {
                const idx = items[0].dataIndex;
                const rec = dailyRecords[idx];
                const tag = rec.isWeekend ? " [주말]" : " [평일]";
                return `${rec.fullDateLabel}${tag}`;
              },
              label: function (context) {
                const idx = context.dataIndex;
                const rec = dailyRecords[idx];
                return [
                  ` 일일 매출: ${formatCurrency(rec.totalRevenue)}`,
                  ` 판매 수량: ${formatNumber(rec.totalQty)}건`
                ];
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              color: "rgba(148, 163, 184, 0.1)"
            },
            ticks: {
              color: "#cbd5e1",
              maxRotation: 45,
              minRotation: 30,
              autoSkip: true,
              maxTicksLimit: 15,
              font: {
                size: 11
              }
            }
          },
          y: {
            beginAtZero: true,
            grid: {
              color: "rgba(148, 163, 184, 0.14)"
            },
            ticks: {
              color: "#cbd5e1",
              font: {
                size: 11
              },
              callback: function (value) {
                return formatCurrency(value);
              }
            }
          }
        }
      }
    });
  }

  /**
   * ② 메뉴별 총 판매량 막대 차트 (메뉴별 고유 색상 + 상세 호버 툴팁)
   */
  function renderMenuSalesChart(menuTotals, grandTotalQty) {
    const canvas = document.getElementById("menuSalesChart");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (menuBarChartInstance) {
      menuBarChartInstance.destroy();
    }

    menuBarChartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels: menuTotals.map((m) => m.name),
        datasets: [
          {
            label: "누적 판매량 (건)",
            data: menuTotals.map((m) => m.totalQty),
            backgroundColor: menuTotals.map((m) => m.color),
            borderColor: menuTotals.map((m) => m.borderColor),
            borderWidth: 1.5,
            borderRadius: 8,
            borderSkipped: false,
            barPercentage: 0.62
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            titleColor: "#f8fafc",
            bodyColor: "#e2e8f0",
            borderColor: "rgba(148, 163, 184, 0.35)",
            borderWidth: 1,
            padding: 12,
            cornerRadius: 10,
            callbacks: {
              title: function (items) {
                const idx = items[0].dataIndex;
                const item = menuTotals[idx];
                return `${item.name} (단가 ${formatCurrency(item.price)})`;
              },
              label: function (context) {
                const idx = context.dataIndex;
                const item = menuTotals[idx];
                const share =
                  grandTotalQty > 0 ? ((item.totalQty / grandTotalQty) * 100).toFixed(1) : "0.0";
                return [
                  ` 누적 판매량: ${formatNumber(item.totalQty)}개 (${share}%)`,
                  ` 메뉴 누적 매출: ${formatCurrency(item.totalRevenue)}`
                ];
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: "#e2e8f0",
              font: {
                size: 12,
                weight: "600"
              }
            }
          },
          y: {
            beginAtZero: true,
            grid: {
              color: "rgba(148, 163, 184, 0.14)"
            },
            ticks: {
              color: "#cbd5e1",
              font: {
                size: 11
              },
              callback: function (value) {
                return `${formatNumber(value)}개`;
              }
            }
          }
        }
      }
    });
  }

  /**
   * ③ 요일별 평균 매출 표 렌더링 (요일, 평균 일 매출, 해당 요일 발생 총 날짜 수)
   */
  function renderWeekdayTable(weekdayStats, metrics) {
    const tbody = document.getElementById("weekday-table-body");
    const tfoot = document.getElementById("weekday-table-foot");
    if (!tbody) return;

    tbody.innerHTML = "";

    const maxAvg = Math.max(...weekdayStats.map((w) => w.averageRevenue), 1);

    weekdayStats.forEach((row) => {
      const tr = document.createElement("tr");
      if (row.isWeekend) {
        tr.classList.add("is-weekend-row");
      }

      const ratioWidth = Math.round((row.averageRevenue / maxAvg) * 100);
      const badgeHtml = row.isWeekend
        ? '<span class="day-badge weekend">주말</span>'
        : '<span class="day-badge weekday">평일</span>';

      tr.innerHTML = `
        <td>
          <div class="day-cell">
            <span class="day-name">${row.dayName}</span>
            ${badgeHtml}
          </div>
        </td>
        <td class="num-cell">
          <div class="avg-cell-wrap">
            <span class="avg-value">${formatCurrency(row.averageRevenue)}</span>
            <div class="mini-bar-track" aria-hidden="true">
              <div class="mini-bar-fill ${row.isWeekend ? "weekend" : ""}" style="width: ${ratioWidth}%"></div>
            </div>
          </div>
        </td>
        <td class="num-cell">${formatNumber(row.dayCount)}일</td>
      `;

      tbody.appendChild(tr);
    });

    if (tfoot) {
      tfoot.innerHTML = `
        <tr>
          <td><strong>전체 기간 평균 / 합계</strong></td>
          <td class="num-cell"><strong>${formatCurrency(metrics.dailyAverageRevenue)}</strong></td>
          <td class="num-cell"><strong>${formatNumber(metrics.totalDays)}일</strong></td>
        </tr>
      `;
    }
  }

  /**
   * 브라우저 콘솔 검증 로그 출력 (⑥ 검증 규칙)
   */
  function logVerificationToConsole(info, metrics) {
    console.group(`☕ [${info.name}] 매출 대시보드 검증 결과`);
    console.log(`집계 기간: ${info.periodLabel} (총 ${metrics.totalDays}일)`);
    console.log(`최종 총매출 합계: ${formatCurrency(metrics.grandTotalRevenue)}`);
    console.log(`전체 기간 총 판매 건수: ${formatNumber(metrics.grandTotalQty)}건`);
    console.log(`30일 일평균 매출: ${formatCurrency(metrics.dailyAverageRevenue)}`);
    if (metrics.peakDay) {
      console.log(
        `단일 일 최고 매출액: ${formatCurrency(metrics.peakDay.totalRevenue)} (${metrics.peakDay.fullDateLabel})`
      );
    }
    console.log(
      `평일 평균: ${formatCurrency(metrics.weekdayAverageRevenue)} / 주말 평균: ${formatCurrency(
        metrics.weekendAverageRevenue
      )} (주말 +${metrics.weekendLiftPercent.toFixed(1)}%)`
    );
    console.table(
      metrics.weekdayStats.map((w) => ({
        요일: w.dayName,
        평균_일_매출: formatCurrency(w.averageRevenue),
        발생_날짜_수: `${w.dayCount}일`
      }))
    );
    console.groupEnd();
  }

  /**
   * 대시보드 초기화
   */
  function initDashboard() {
    if (typeof CAFE_MENU === "undefined" || typeof DAILY_SALES === "undefined") {
      console.error("data.js가 올바르게 로드되지 않았습니다.");
      return;
    }

    if (typeof Chart !== "undefined") {
      Chart.defaults.font.family =
        "'Pretendard', 'Noto Sans KR', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";
      Chart.defaults.color = "#cbd5e1";
    }

    const metrics = calculateDashboardMetrics(CAFE_MENU, DAILY_SALES);

    renderSummaryCards(CAFE_INFO, metrics);
    renderDailySalesChart(metrics.dailyRecords);
    renderMenuSalesChart(metrics.menuTotals, metrics.grandTotalQty);
    renderWeekdayTable(metrics.weekdayStats, metrics);
    logVerificationToConsole(CAFE_INFO, metrics);
  }

  document.addEventListener("DOMContentLoaded", initDashboard);
})();
