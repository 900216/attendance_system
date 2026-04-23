/**
 * 國定假日資料庫與勞基法規則引擎
 * 依據行政院人事行政總處頒布之國定假日
 * 以及勞動基準法相關規定
 */

// ============================================================
// 一、國定假日資料庫（依行政院人事行政總處公告）
// ============================================================

export interface Holiday {
  date: string; // YYYY-MM-DD
  name: string;
  type: 'national' | 'makeup_workday'; // 國定假日 / 補班日
}

/**
 * 取得指定年度的國定假日清單
 * 依據《紀念日及節日實施辦法》及行政院人事行政總處公告
 */
export function getHolidaysForYear(year: number): Holiday[] {
  const holidays: Holiday[] = [];

  // 1. 中華民國開國紀念日（元旦）- 1月1日
  holidays.push({ date: `${year}-01-01`, name: '開國紀念日(元旦)', type: 'national' });

  // 2. 農曆除夕（約1月下旬~2月中旬，每年不同）
  // 3. 春節（農曆正月初一至初三）
  const lunarNewYear = getLunarNewYearDates(year);
  lunarNewYear.forEach(h => holidays.push(h));

  // 4. 二二八和平紀念日 - 2月28日
  holidays.push({ date: `${year}-02-28`, name: '和平紀念日', type: 'national' });

  // 5. 兒童節 - 4月4日
  holidays.push({ date: `${year}-04-04`, name: '兒童節', type: 'national' });

  // 6. 民族掃墓節（清明節）- 約4月4日或5日
  const qingming = getQingmingDate(year);
  if (qingming !== `${year}-04-04`) {
    holidays.push({ date: qingming, name: '民族掃墓節(清明)', type: 'national' });
  } else {
    // 清明與兒童節同日，已包含
    const existing = holidays.find(h => h.date === `${year}-04-04`);
    if (existing) existing.name = '兒童節/清明節';
  }

  // 7. 勞動節 - 5月1日
  holidays.push({ date: `${year}-05-01`, name: '勞動節', type: 'national' });

  // 8. 端午節（農曆五月初五）
  const dragonBoat = getDragonBoatDate(year);
  holidays.push({ date: dragonBoat, name: '端午節', type: 'national' });

  // 9. 中秋節（農曆八月十五）
  const midAutumn = getMidAutumnDate(year);
  holidays.push({ date: midAutumn, name: '中秋節', type: 'national' });

  // 10. 國慶日 - 10月10日
  holidays.push({ date: `${year}-10-10`, name: '國慶日', type: 'national' });

  // 加入補假日（國定假日遇週六提前至週五補假，遇週日順延至週一補假）
  const adjustedHolidays = addSubstituteHolidays(holidays, year);

  return adjustedHolidays;
}

/**
 * 農曆新年日期對照表（2024-2030）
 * 除夕 + 春節初一至初三
 */
function getLunarNewYearDates(year: number): Holiday[] {
  const lunarNewYearMap: Record<number, string[]> = {
    2024: ['2024-02-08', '2024-02-09', '2024-02-10', '2024-02-11'], // 除夕2/8, 初一2/9, 初二2/10, 初三2/11 (甲辰龍年)
    2025: ['2025-01-28', '2025-01-29', '2025-01-30', '2025-01-31'], // 除夕1/28, 初一1/29, 初二1/30, 初三1/31 (乙巳蛇年)
    2026: ['2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19'], // 除夕2/16, 初一2/17, 初二2/18, 初三2/19 (丙午馬年)
    2027: ['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08'], // 除夕2/5, 初一2/6, 初二2/7, 初三2/8 (丁未羊年)
    2028: ['2028-01-25', '2028-01-26', '2028-01-27', '2028-01-28'], // 除夕1/25, 初一1/26, 初二1/27, 初三1/28 (戊申猴年)
    2029: ['2029-02-12', '2029-02-13', '2029-02-14', '2029-02-15'], // 除夕2/12, 初一2/13, 初二2/14, 初三2/15 (己酉雞年)
    2030: ['2030-02-02', '2030-02-03', '2030-02-04', '2030-02-05'], // 除夕2/2, 初一2/3, 初二2/4, 初三2/5 (庚戌狗年)
  };
  const names = ['農曆除夕', '春節(初一)', '春節(初二)', '春節(初三)'];
  const dates = lunarNewYearMap[year] || lunarNewYearMap[2026];
  return dates.map((d, i) => ({ date: d, name: names[i], type: 'national' as const }));
}

/**
 * 清明節日期（通常為4月4日或4月5日）
 */
function getQingmingDate(year: number): string {
  const qingmingMap: Record<number, string> = {
    2024: '2024-04-04',
    2025: '2025-04-04',
    2026: '2026-04-05',
    2027: '2027-04-05',
    2028: '2028-04-04',
    2029: '2029-04-04',
    2030: '2030-04-05',
  };
  return qingmingMap[year] || `${year}-04-05`;
}

/**
 * 端午節日期對照表
 */
function getDragonBoatDate(year: number): string {
  const map: Record<number, string> = {
    2024: '2024-06-10',
    2025: '2025-05-31',
    2026: '2026-06-19',
    2027: '2027-06-09',
    2028: '2028-05-28',
    2029: '2029-06-16',
    2030: '2030-06-05',
  };
  return map[year] || `${year}-06-10`;
}

/**
 * 中秋節日期對照表
 */
function getMidAutumnDate(year: number): string {
  const map: Record<number, string> = {
    2024: '2024-09-17',
    2025: '2025-10-06',
    2026: '2026-09-25',
    2027: '2027-09-15',
    2028: '2028-10-03',
    2029: '2029-09-22',
    2030: '2030-09-12',
  };
  return map[year] || `${year}-09-15`;
}

/**
 * 補假規則：國定假日遇週六提前至週五補假，遇週日順延至週一補假
 */
function addSubstituteHolidays(holidays: Holiday[], year: number): Holiday[] {
  const result = [...holidays];
  const existingDates = new Set(result.map(h => h.date));

  holidays.forEach(h => {
    if (h.type !== 'national') return;
    const d = new Date(h.date + 'T00:00:00');
    const dow = d.getDay();

    if (dow === 6) {
      // 週六 → 提前至週五補假
      const fri = new Date(d);
      fri.setDate(fri.getDate() - 1);
      const friStr = fri.toISOString().split('T')[0];
      if (!existingDates.has(friStr)) {
        result.push({ date: friStr, name: `${h.name}(補假)`, type: 'national' });
        existingDates.add(friStr);
      }
    } else if (dow === 0) {
      // 週日 → 順延至週一補假
      const mon = new Date(d);
      mon.setDate(mon.getDate() + 1);
      const monStr = mon.toISOString().split('T')[0];
      if (!existingDates.has(monStr)) {
        result.push({ date: monStr, name: `${h.name}(補假)`, type: 'national' });
        existingDates.add(monStr);
      }
    }
  });

  return result.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * 判斷指定日期是否為國定假日
 */
export function isNationalHoliday(dateStr: string): Holiday | null {
  const year = parseInt(dateStr.split('-')[0]);
  const holidays = getHolidaysForYear(year);
  return holidays.find(h => h.date === dateStr && h.type === 'national') || null;
}

/**
 * 取得指定月份的國定假日
 */
export function getMonthHolidays(year: number, month: number): Holiday[] {
  const holidays = getHolidaysForYear(year);
  const monthStr = String(month).padStart(2, '0');
  return holidays.filter(h => h.date.startsWith(`${year}-${monthStr}`));
}


// ============================================================
// 二、勞基法規則引擎
// ============================================================

export interface LaborLawConfig {
  regularHoursPerDay: number;       // 每日正常工時上限（8小時）
  regularHoursPerWeek: number;      // 每週正常工時上限（40小時）
  overtimeLimit2: number;           // 前2小時加班
  overtimeLimit4: number;           // 後2小時加班（第3-4小時）
  restDayOvertimeFirst2: number;    // 休息日加班前2小時
  restDayOvertimeAfter2: number;    // 休息日加班2小時後
  holidayOvertimeFirst8: number;    // 國定假日/例假日加班前8小時
  holidayOvertimeAfter8: number;    // 國定假日/例假日加班8小時後
  compDayThreshold: number;         // 轉代休門檻（超過8小時）
  weeklyRestDay: number;            // 每週例假日（至少1日）
  weeklyFlexRestDay: number;        // 每週休息日（至少1日）
  minHourlyWage: number;            // 基本時薪（2026年）
  minMonthlyWage: number;           // 基本月薪（2026年）
}

export const LABOR_LAW_2026: LaborLawConfig = {
  regularHoursPerDay: 8,
  regularHoursPerWeek: 40,
  overtimeLimit2: 1.34,             // 加班前2小時：平日每小時工資 x 1.34
  overtimeLimit4: 1.67,             // 加班後2小時：平日每小時工資 x 1.67
  restDayOvertimeFirst2: 1.34,      // 休息日前2小時：x 1.34
  restDayOvertimeAfter2: 1.67,      // 休息日2小時後：x 1.67
  holidayOvertimeFirst8: 2.0,       // 國定假日前8小時：加倍（原薪+加班費）
  holidayOvertimeAfter8: 2.67,      // 國定假日8小時後：x 2.67
  compDayThreshold: 8,              // 正職超過8小時可轉代休
  weeklyRestDay: 1,                 // 每7日至少1日例假
  weeklyFlexRestDay: 1,             // 每7日至少1日休息日
  minHourlyWage: 190,               // 2026年基本時薪（預估）
  minMonthlyWage: 28590,            // 2026年基本月薪（預估）
};

/**
 * 計算加班費
 * @param regularHourlyRate 平日每小時工資
 * @param overtimeHours 加班時數
 * @param dayType 日期類型
 */
export function calculateOvertimePay(
  regularHourlyRate: number,
  overtimeHours: number,
  dayType: 'workday' | 'restday' | 'holiday' | 'national_holiday'
): { pay: number; breakdown: string } {
  const config = LABOR_LAW_2026;
  let pay = 0;
  let breakdown = '';

  if (dayType === 'workday') {
    // 平日加班
    if (overtimeHours <= 2) {
      pay = regularHourlyRate * config.overtimeLimit2 * overtimeHours;
      breakdown = `前${overtimeHours}小時 × ${config.overtimeLimit2} = ${pay.toFixed(0)}`;
    } else {
      const first2 = regularHourlyRate * config.overtimeLimit2 * 2;
      const remaining = regularHourlyRate * config.overtimeLimit4 * (overtimeHours - 2);
      pay = first2 + remaining;
      breakdown = `前2小時 × ${config.overtimeLimit2} = ${first2.toFixed(0)}，後${(overtimeHours - 2).toFixed(1)}小時 × ${config.overtimeLimit4} = ${remaining.toFixed(0)}`;
    }
  } else if (dayType === 'restday') {
    // 休息日加班
    if (overtimeHours <= 2) {
      pay = regularHourlyRate * config.restDayOvertimeFirst2 * overtimeHours;
      breakdown = `休息日前${overtimeHours}小時 × ${config.restDayOvertimeFirst2}`;
    } else {
      const first2 = regularHourlyRate * config.restDayOvertimeFirst2 * 2;
      const remaining = regularHourlyRate * config.restDayOvertimeAfter2 * (overtimeHours - 2);
      pay = first2 + remaining;
      breakdown = `休息日前2小時 × ${config.restDayOvertimeFirst2}，後${(overtimeHours - 2).toFixed(1)}小時 × ${config.restDayOvertimeAfter2}`;
    }
  } else if (dayType === 'holiday' || dayType === 'national_holiday') {
    // 國定假日/例假日加班
    if (overtimeHours <= 8) {
      pay = regularHourlyRate * config.holidayOvertimeFirst8 * overtimeHours;
      breakdown = `國定假日前${overtimeHours}小時 × ${config.holidayOvertimeFirst8}（加倍發給）`;
    } else {
      const first8 = regularHourlyRate * config.holidayOvertimeFirst8 * 8;
      const remaining = regularHourlyRate * config.holidayOvertimeAfter8 * (overtimeHours - 8);
      pay = first8 + remaining;
      breakdown = `國定假日前8小時 × ${config.holidayOvertimeFirst8}，後${(overtimeHours - 8).toFixed(1)}小時 × ${config.holidayOvertimeAfter8}`;
    }
  }

  return { pay: Math.round(pay), breakdown };
}

/**
 * 判斷日期類型
 */
export function getDayTypeByLaw(dateStr: string): 'workday' | 'restday' | 'holiday' | 'national_holiday' {
  const holiday = isNationalHoliday(dateStr);
  if (holiday) return 'national_holiday';

  const d = new Date(dateStr + 'T00:00:00');
  const dow = d.getDay();
  if (dow === 0) return 'holiday';     // 週日 = 例假日
  if (dow === 6) return 'restday';     // 週六 = 休息日
  return 'workday';
}

/**
 * 取得日期類型的中文名稱
 */
export function getDayTypeName(dateStr: string): string {
  const dayType = getDayTypeByLaw(dateStr);
  const holiday = isNationalHoliday(dateStr);

  if (holiday) return `國定假日(${holiday.name})`;
  if (dayType === 'holiday') return '例假日';
  if (dayType === 'restday') return '休息日';
  return '工作日';
}

/**
 * 取得日期類型對應的顏色
 */
export function getDayTypeColor(dateStr: string): { bg: string; text: string; border: string; badge: string } {
  const dayType = getDayTypeByLaw(dateStr);

  switch (dayType) {
    case 'national_holiday':
      return { bg: 'bg-[#ff4444]', text: 'text-white', border: 'border-[#cc0000]', badge: '#ff4444' };
    case 'holiday':
      return { bg: 'bg-[#ffe0e0]', text: 'text-[#cc0000]', border: 'border-[#ff9999]', badge: '#ff4444' };
    case 'restday':
      return { bg: 'bg-[#e0f0ff]', text: 'text-[#0055aa]', border: 'border-[#99ccff]', badge: '#4488ff' };
    default:
      return { bg: 'bg-white', text: 'text-[#333]', border: 'border-[#ccc]', badge: '#999' };
  }
}

/**
 * 檢查排班是否符合勞基法
 */
export function validateScheduleByLaw(
  weekSchedules: { date: string; hours: number }[],
  employeeType: 'fulltime' | 'parttime'
): { valid: boolean; warnings: string[] } {
  const warnings: string[] = [];
  const config = LABOR_LAW_2026;

  // 計算週總工時
  const totalHours = weekSchedules.reduce((sum, s) => sum + s.hours, 0);

  if (employeeType === 'fulltime') {
    // 正職：每週正常工時不得超過40小時
    if (totalHours > config.regularHoursPerWeek) {
      warnings.push(`週總工時 ${totalHours} 小時超過法定上限 ${config.regularHoursPerWeek} 小時，超出部分需計算加班費`);
    }
  }

  // 檢查每日工時
  weekSchedules.forEach(s => {
    if (s.hours > 12) {
      warnings.push(`${s.date} 工時 ${s.hours} 小時超過每日上限 12 小時`);
    }
    if (s.hours > config.regularHoursPerDay) {
      const overtime = s.hours - config.regularHoursPerDay;
      const dayType = getDayTypeByLaw(s.date);
      if (dayType === 'national_holiday') {
        warnings.push(`${s.date} 為國定假日，出勤需加倍發給工資`);
      }
    }
  });

  // 檢查是否有連續工作超過6天
  const workDays = weekSchedules.filter(s => s.hours > 0).length;
  if (workDays >= 7) {
    warnings.push('每7日應有1日例假及1日休息日，本週排班7天可能違反勞基法');
  }

  return { valid: warnings.length === 0, warnings };
}

/**
 * 計算正職員工超時轉代休
 * 超過8小時的部分可轉為代休
 */
export function calculateCompDayHours(dailyHours: number): { regularHours: number; overtimeHours: number; compDayEligible: boolean } {
  const config = LABOR_LAW_2026;
  if (dailyHours <= config.compDayThreshold) {
    return { regularHours: dailyHours, overtimeHours: 0, compDayEligible: false };
  }
  const overtime = dailyHours - config.compDayThreshold;
  return { regularHours: config.compDayThreshold, overtimeHours: overtime, compDayEligible: true };
}


// ============================================================
// 三、ZONE 與門市管理
// ============================================================

export interface Zone {
  id: string;
  name: string;
  manager?: string;
}

export interface Store {
  id: string;
  code: string;
  name: string;
  zoneId: string;
  district?: string;
  address?: string;
  phone?: string;
  manager?: string;
}

const DEFAULT_ZONES: Zone[] = [
  { id: 'z1', name: '北一區營業部副總經理' },
  { id: 'z2', name: '北二區營業部副總經理' },
  { id: 'z3', name: '中區營業部副總經理' },
  { id: 'z4', name: '南區營業部副總經理' },
];

const DEFAULT_STORES: Store[] = [
  { id: 's1', code: '201520', name: '龜山門市', zoneId: 'z1', district: '大安區' },
  { id: 's2', code: '201521', name: '中和門市', zoneId: 'z1', district: '中和區' },
  { id: 's3', code: '201522', name: '永和門市', zoneId: 'z1', district: '永和區' },
  { id: 's4', code: '201530', name: '板橋門市', zoneId: 'z2', district: '板橋區' },
  { id: 's5', code: '201540', name: '台中門市', zoneId: 'z3', district: '西屯區' },
  { id: 's6', code: '201550', name: '高雄門市', zoneId: 'z4', district: '前鎮區' },
];

export function getZones(): Zone[] {
  const stored = localStorage.getItem('zones');
  if (stored) return JSON.parse(stored);
  localStorage.setItem('zones', JSON.stringify(DEFAULT_ZONES));
  return DEFAULT_ZONES;
}

export function saveZones(zones: Zone[]) {
  localStorage.setItem('zones', JSON.stringify(zones));
}

export function getStores(): Store[] {
  const stored = localStorage.getItem('stores');
  if (stored) return JSON.parse(stored);
  localStorage.setItem('stores', JSON.stringify(DEFAULT_STORES));
  return DEFAULT_STORES;
}

export function saveStores(stores: Store[]) {
  localStorage.setItem('stores', JSON.stringify(stores));
}

export function getStoresByZone(zoneId: string): Store[] {
  return getStores().filter(s => s.zoneId === zoneId);
}
