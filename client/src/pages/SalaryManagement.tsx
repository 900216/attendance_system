/**
 * 薪資管理專區
 * 功能：
 * 1. 薪資計算（依勞基法：基本薪資、加班費、國定假日加倍工資）
 * 2. 薪資條產生與列印
 * 3. 薪資報表（月報/週報）
 * 4. 正職月薪管理、時薪制薪資管理
 */
import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';
import {
  isNationalHoliday,
  getDayTypeByLaw,
  calculateOvertimePay,
  LABOR_LAW_2026,
} from '@/lib/holidays';
import { openPayslipPreview, generatePayslipPDF, PayslipData } from '@/lib/payslip';

interface Employee {
  id: string;
  name: string;
  position: string;
  employeeType?: string;
  hourlyRate: number;
  department?: string;
  monthlySalary?: number;
  compDayBalance?: number;
  joinDate?: string;
}

interface ScheduleEntry {
  employeeId: string;
  date: string;
  shiftType: string;
  startTime: string;
  endTime: string;
  hours: number;
  dayType?: string;
  isLeave?: boolean;
}

interface SalaryRecord {
  id: string;
  employeeId: string;
  period: string;
  periodStart: string;
  periodEnd: string;
  baseSalary: number;
  overtimePay: number;
  holidayPay: number;
  totalHours: number;
  overtimeHours: number;
  deductions: number;
  laborInsurance: number;
  healthInsurance: number;
  netSalary: number;
  compDayHours?: number; // 特代休時数
  createdAt: string;
}

export default function SalaryManagement() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [salaryRecords, setSalaryRecords] = useState<SalaryRecord[]>([]);
  const [activeTab, setActiveTab] = useState('calculate');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState('all');
  const [calculatedSalaries, setCalculatedSalaries] = useState<any[]>([]);
  const [showPayslip, setShowPayslip] = useState<string | null>(null);
  const payslipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    
    // 檢查角色：僅管理員可訪問
    if (currentUser.role !== 'admin') {
      toast.error('您沒有權限訪問此頁面');
      setLocation('/dashboard');
      return;
    }
    
    setUser(currentUser);
    const emps: Employee[] = JSON.parse(localStorage.getItem('employees') || '[]');
    setEmployees(emps);
    const scheds: ScheduleEntry[] = JSON.parse(localStorage.getItem('schedules') || '[]');
    setSchedules(scheds);
    const records: SalaryRecord[] = JSON.parse(localStorage.getItem('salary_records') || '[]');
    setSalaryRecords(records);

    // 預設當月
    const now = new Date();
    setSelectedMonth(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  }, [setLocation]);

  // 計算單一員工某月薪資
  const calculateEmployeeSalary = (emp: Employee, monthStr: string) => {
    const [year, month] = monthStr.split('-').map(Number);
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const isPartTime = emp.employeeType === '時薪制人員' || emp.employeeType === '時薪制' || emp.employeeType === 'parttime';

    // 檢查是否有已核准的特代休記錄
    const leaveRecords: any[] = JSON.parse(localStorage.getItem('leave_records') || '[]');
    const approvedCompDayRecords = leaveRecords.filter(r => 
      String(r.employeeId) === String(emp.id) && 
      r.leaveType === '特代休' && 
      r.status === '已核准' &&
      (r.startDate || r.date) && (r.startDate || r.date).startsWith(monthStr)
    );
    const hasApprovedCompDay = approvedCompDayRecords.length > 0;
    
    // 調試日誌
    const allCompDayRecords = leaveRecords.filter(r => r.leaveType === '特代休');
    if (allCompDayRecords.length > 0) {
      console.warn(`DEBUG - Total comp day records: ${allCompDayRecords.length}, emp.id: ${emp.id}, monthStr: ${monthStr}, approved: ${approvedCompDayRecords.length}`);
    }

    let totalHours = 0;
    let regularHours = 0;
    let overtimeHours = 0;
    let baseSalary = 0;
    let overtimePay = 0;
    let holidayPay = 0;
    let workDays = 0;
    let compDayHours = 0; // 特代休時數
    const dailyDetails: any[] = [];

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const schedule = schedules.find(s => s.employeeId === emp.id && s.date === dateStr);
      const lawType = getDayTypeByLaw(dateStr);
      const holiday = isNationalHoliday(dateStr);
      const rate = isPartTime ? (emp.hourlyRate || LABOR_LAW_2026.minHourlyWage) : (emp.hourlyRate || (emp.monthlySalary ? Math.round(emp.monthlySalary / 30 / 8) : LABOR_LAW_2026.minHourlyWage));
      
      // 検查是否有該日期的特代休記錄
      const dayCompDayRecord = approvedCompDayRecords.find(r => (r.startDate || r.date) === dateStr);
      if (dayCompDayRecord) {
        compDayHours += dayCompDayRecord.hours || 0;
      }

      if (schedule && schedule.hours > 0 && !schedule.isLeave) {
        const hours = schedule.hours;
        totalHours += hours;
        workDays++;

        let dayBase = 0;
        let dayOT = 0;
        let dayHoliday = 0;

        if (holiday || lawType === 'national_holiday') {
          // 國定假日出勤：加倍發給
          dayHoliday = rate * hours;
          dayBase = rate * hours;
          holidayPay += dayHoliday;
        } else if (lawType === 'holiday') {
          // 例假日出勤
          dayHoliday = rate * hours * 2;
          dayBase = rate * hours;
          holidayPay += dayHoliday;
        } else if (lawType === 'restday') {
          // 休息日出勤
          if (hours <= 8) {
            dayBase = rate * hours;
            const otResult = calculateOvertimePay(rate, hours, 'restday');
            dayOT = otResult.pay - dayBase;
          } else {
            dayBase = rate * 8;
            regularHours += 8;
            const otHours = hours - 8;
            overtimeHours += otHours;
            const otResult = calculateOvertimePay(rate, otHours, 'restday');
            dayOT = otResult.pay;
          }
          overtimePay += dayOT > 0 ? dayOT : 0;
        } else {
          // 一般工作日
          if (hours <= 8) {
            dayBase = rate * hours;
            regularHours += hours;
          } else {
            dayBase = rate * 8;
            regularHours += 8;
            const otHours = hours - 8;
            // 如果有已核准的特代休，則不計算加班費及加班工時
            if (!hasApprovedCompDay) {
              overtimeHours += otHours;
              const otResult = calculateOvertimePay(rate, otHours, 'workday');
              dayOT = otResult.pay;
              overtimePay += dayOT;
            }
            // 如果有已核准的特代休，加班工時和加班費都不計算
          }
        }

        dailyDetails.push({
          date: dateStr,
          dayType: holiday ? `國定假日(${holiday.name})` : lawType,
          shiftType: schedule.shiftType,
          hours,
          basePay: dayBase,
          overtimePay: dayOT,
          holidayPay: dayHoliday,
          total: dayBase + dayOT + dayHoliday,
        });
      }
    }

    // 正職基本月薪
    if (!isPartTime && emp.monthlySalary) {
      baseSalary = emp.monthlySalary;
    } else {
      baseSalary = Math.round(regularHours * (isPartTime ? (emp.hourlyRate || LABOR_LAW_2026.minHourlyWage) : (emp.hourlyRate || LABOR_LAW_2026.minHourlyWage)));
    }

    // 勞健保扣除（簡化計算）
    const laborInsurance = isPartTime ? 0 : Math.round(baseSalary * 0.023); // 勞保自付額約2.3%
    const healthInsurance = isPartTime ? 0 : Math.round(baseSalary * 0.0152); // 健保自付額約1.52%
    const deductions = laborInsurance + healthInsurance;
    const netSalary = baseSalary + overtimePay + holidayPay - deductions;

    // 調試：顯示compDayHours
    if (compDayHours > 0) {
      console.log(`${emp.name} 的特代休時數: ${compDayHours}`);
    }
    
    return {
      employeeId: emp.id,
      employeeName: emp.name,
      employeeType: isPartTime ? '時薪制' : '正職',
      position: emp.position,
      period: monthStr,
      baseSalary,
      overtimePay: Math.round(overtimePay),
      holidayPay: Math.round(holidayPay),
      totalHours,
      regularHours,
      overtimeHours,
      workDays,
      deductions,
      laborInsurance,
      healthInsurance,
      netSalary: Math.round(netSalary),
      dailyDetails,
      hourlyRate: emp.hourlyRate || LABOR_LAW_2026.minHourlyWage,
      monthlySalary: emp.monthlySalary || 0,
      compDayHours, // 特代休時數
      hasApprovedCompDay, // 是否有已核准的特代休
    };
  };

  // 批次計算
  const handleCalculate = () => {
    if (!selectedMonth) { toast.error('請選擇計算月份'); return; }
    const targetEmps = selectedEmployee === 'all' ? employees : employees.filter(e => e.id === selectedEmployee);
    if (targetEmps.length === 0) { toast.error('無員工可計算'); return; }
    const results = targetEmps.map(emp => calculateEmployeeSalary(emp, selectedMonth));
    setCalculatedSalaries(results);
    toast.success(`已計算 ${results.length} 位員工的 ${selectedMonth} 薪資`);
  };

  // 儲存薪資記錄
  const handleSaveRecords = () => {
    if (calculatedSalaries.length === 0) { toast.error('請先計算薪資'); return; }
    const newRecords: SalaryRecord[] = calculatedSalaries.map(s => ({
      id: `SAL-${s.employeeId}-${s.period}-${Date.now()}`,
      employeeId: s.employeeId,
      period: s.period,
      periodStart: `${s.period}-01`,
      periodEnd: `${s.period}-${new Date(Number(s.period.split('-')[0]), Number(s.period.split('-')[1]), 0).getDate()}`,
      baseSalary: s.baseSalary,
      overtimePay: s.overtimePay,
      holidayPay: s.holidayPay,
      totalHours: s.totalHours,
      overtimeHours: s.overtimeHours,
      deductions: s.deductions,
      laborInsurance: s.laborInsurance,
      healthInsurance: s.healthInsurance,
      netSalary: s.netSalary,
      compDayHours: s.compDayHours || 0, // 特代休時數
      createdAt: new Date().toISOString(),
    }));
    // 移除同期同人舊記錄
    const filtered = salaryRecords.filter(r => !newRecords.some(n => n.employeeId === r.employeeId && n.period === r.period));
    const all = [...filtered, ...newRecords];
    setSalaryRecords(all);
    localStorage.setItem('salary_records', JSON.stringify(all));
    toast.success(`已儲存 ${newRecords.length} 筆薪資記錄`);
  };

  // 匯出CSV
  const exportCSV = () => {
    if (calculatedSalaries.length === 0) { toast.error('請先計算薪資'); return; }
    const headers = ['員工編號', '姓名', '類型', '職位', '月份', '基本薪資', '加班費', '國定假日加給', '總工時', '加班工時', '勞保扣除', '健保扣除', '實發薪資'];
    const rows = calculatedSalaries.map(s => [s.employeeId, s.employeeName, s.employeeType, s.position, s.period, s.baseSalary, s.overtimePay, s.holidayPay, s.totalHours, s.overtimeHours, s.laborInsurance, s.healthInsurance, s.netSalary]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `薪資報表_${selectedMonth}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('已匯出CSV');
  };

  // 生成薪資單數據
  const generatePayslipData = (salary: any): PayslipData => {
    console.log('generatePayslipData - salary object:', salary);
    console.log('generatePayslipData - salary.compDayHours:', salary.compDayHours);
    return {
      companyName: '統一超商股份有限公司',
      employeeId: salary.employeeId,
      employeeName: salary.employeeName,
      position: salary.position,
      department: user?.department || '總部',
      payslipNo: `PAY-${salary.employeeId}-${salary.period.replace('-', '')}`,
      payslipDate: new Date().toLocaleDateString('zh-TW'),
      period: salary.period,
      periodStart: `${salary.period}-01`,
      periodEnd: `${salary.period}-${new Date(Number(salary.period.split('-')[0]), Number(salary.period.split('-')[1]), 0).getDate()}`,
      specialBonus: 0,
      hourlyWage: salary.baseSalary,
      holidayAllowance: salary.holidayPay,
      baseSalary: salary.baseSalary,
      overtimePay: salary.overtimePay,
      holidayPay: salary.holidayPay,
      healthInsurance: salary.healthInsurance,
      laborInsurance: salary.laborInsurance,
      employmentInsurance: 0,
      welfareContribution: 0,
      retirementContribution: 0,
      specialLeaveHours: 0,
      overtimeHours: salary.overtimeHours,
      holidayHours: 0,
      dailyShiftHours: salary.regularHours,
      companyBenefits: 0,
      specialLeaveCarryover: 0,
      remainingSpecialLeave: 0,
      remainingCompDay: 0, // 刻餘代休假（暫不計算）
      compDayAccumulated: salary.compDayHours || 0, // 本月已轉入特代休時數
      grossIncome: salary.baseSalary + salary.overtimePay + salary.holidayPay,
      incomeTax: 0,
      totalDeductions: salary.deductions,
      netSalary: salary.netSalary,
      workDays: salary.workDays,
      totalHours: salary.totalHours,
      regularHours: salary.regularHours,
    };
  };

  // 預覽薪資單
  const previewPayslip = (salary: any) => {
    console.log('Preview salary object:', salary);
    console.log('compDayHours:', salary.compDayHours);
    const data = generatePayslipData(salary);
    console.log('Generated payslip data compDayAccumulated:', data.compDayAccumulated);
    openPayslipPreview(data);
    toast.success('已開啟薪資單預覽');
  };

  // 匯出薪資單PDF
  const exportPayslipPDF = (salary: any) => {
    const data = generatePayslipData(salary);
    generatePayslipPDF(data, `薪資單_${salary.employeeName}_${salary.period}.html`);
    toast.success('已匯出薪資單');
  };

  // 列印薪資條
  const printPayslip = (salary: any) => {
    const storeName = user?.department || '總部';
    const w = window.open('', '_blank');
    if (!w) { toast.error('無法開啟列印視窗'); return; }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>薪資條</title>
    <style>body{font-family:'Microsoft JhengHei',sans-serif;font-size:11px;margin:20px}
    table{border-collapse:collapse;width:100%;margin-bottom:15px}th,td{border:1px solid #333;padding:4px 8px}
    th{background:#e0e0e0;text-align:left}.title{font-size:16px;font-weight:bold;text-align:center;margin-bottom:15px}
    .section{font-size:12px;font-weight:bold;background:#f0f0f0;padding:4px 8px;margin:10px 0 5px}
    .total{font-size:14px;font-weight:bold;text-align:right;margin-top:10px;border-top:2px solid #333;padding-top:8px}
    .note{font-size:9px;color:#666;margin-top:15px}
    @media print{body{margin:10mm}}</style></head><body>
    <div class="title">薪 資 條</div>
    <table>
      <tr><th width="120">門市</th><td>${storeName}</td><th width="120">薪資月份</th><td>${salary.period}</td></tr>
      <tr><th>員工編號</th><td>${salary.employeeId}</td><th>姓名</th><td>${salary.employeeName}</td></tr>
      <tr><th>職位</th><td>${salary.position}</td><th>員工類型</th><td>${salary.employeeType}</td></tr>
    </table>
    <div class="section">出勤統計</div>
    <table>
      <tr><th width="120">出勤天數</th><td>${salary.workDays} 天</td><th width="120">總工時</th><td>${salary.totalHours.toFixed(1)} 小時</td></tr>
      <tr><th>正常工時</th><td>${salary.regularHours.toFixed(1)} 小時</td><th>加班工時</th><td>${salary.overtimeHours.toFixed(1)} 小時</td></tr>
    </table>
    <div class="section">薪資明細</div>
    <table>
      <tr><th width="200">項目</th><th width="100">金額</th><th>說明</th></tr>
      <tr><td>基本薪資</td><td style="text-align:right">$${salary.baseSalary.toLocaleString()}</td><td>${salary.employeeType === '時薪制' ? `時薪 $${salary.hourlyRate} × ${salary.regularHours}h` : `月薪 $${salary.monthlySalary.toLocaleString()}`}</td></tr>
      <tr><td>加班費</td><td style="text-align:right">$${salary.overtimePay.toLocaleString()}</td><td>依勞基法§24計算（前2h×1.34，後2h×1.67）</td></tr>
      <tr><td>國定假日/例假日加給</td><td style="text-align:right">$${salary.holidayPay.toLocaleString()}</td><td>依勞基法§39加倍發給</td></tr>
      <tr style="background:#f0f0f0;font-weight:bold"><td>應發合計</td><td style="text-align:right">$${(salary.baseSalary + salary.overtimePay + salary.holidayPay).toLocaleString()}</td><td></td></tr>
    </table>
    <div class="section">扣除項目</div>
    <table>
      <tr><th width="200">項目</th><th width="100">金額</th><th>說明</th></tr>
      <tr><td>勞保自付額</td><td style="text-align:right">$${salary.laborInsurance.toLocaleString()}</td><td>約薪資 2.3%</td></tr>
      <tr><td>健保自付額</td><td style="text-align:right">$${salary.healthInsurance.toLocaleString()}</td><td>約薪資 1.52%</td></tr>
      <tr style="background:#f0f0f0;font-weight:bold"><td>扣除合計</td><td style="text-align:right">$${salary.deductions.toLocaleString()}</td><td></td></tr>
    </table>
    <div class="total">實發薪資：NT$ ${salary.netSalary.toLocaleString()}</div>
    <div class="note">
    <p>*本薪資條依據排班系統工時記錄及勞動基準法相關規定計算。</p>
    <p>*加班費計算依據：平日加班前2小時×1.34，後2小時×1.67；休息日加班前2小時×1.34，後6小時×1.67。</p>
    <p>*國定假日出勤依勞基法§39加倍發給工資。</p>
    <p>*如有疑問請洽人事部門。公司內部文件，禁止外洩。</p>
    </div></body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 500);
  };

  // 歷史記錄
  const filteredRecords = useMemo(() => {
    let records = salaryRecords;
    if (selectedMonth) records = records.filter(r => r.period === selectedMonth);
    if (selectedEmployee !== 'all') records = records.filter(r => r.employeeId === selectedEmployee);
    return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [salaryRecords, selectedMonth, selectedEmployee]);

  if (!user) return null;

  const tabs = [
    { key: 'calculate', label: '薪資計算' },
    { key: 'payslip', label: '薪資條' },
    { key: 'history', label: '薪資記錄' },
    { key: 'settings', label: '薪資參數' },
  ];

  return (
    <SystemLayout activeMenu="system" activeSubMenu="/salary">
      <div className="max-w-full mx-auto">
        {/* 標題 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm flex items-center justify-between">
          <span className="text-sm font-bold">薪資管理專區</span>
          <div className="flex gap-1">
            {tabs.map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key)}
                className={`px-3 py-1 text-[11px] rounded-sm border ${activeTab === t.key ? 'bg-white text-[#4a6fa5] border-white font-bold' : 'bg-transparent text-white border-white/50 hover:bg-white/20'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 查詢條件 */}
        <div className="bg-white border border-[#999] border-t-0 p-3">
          <div className="flex items-center gap-3 flex-wrap">
            <label className="text-xs font-bold text-[#333]">薪資月份：</label>
            <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)}
              className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white" />
            <label className="text-xs font-bold text-[#333] ml-3">員工：</label>
            <select value={selectedEmployee} onChange={e => setSelectedEmployee(e.target.value)}
              className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white">
              <option value="all">全部員工</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.id} {e.name}</option>)}
            </select>
            {activeTab === 'calculate' && (
              <>
                <button onClick={handleCalculate} className="px-4 py-1 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95] font-bold ml-3">計算薪資</button>
                {calculatedSalaries.length > 0 && (
                  <>
                    <button onClick={handleSaveRecords} className="px-3 py-1 text-xs bg-[#28a745] text-white rounded-sm hover:bg-[#218838]">儲存記錄</button>
                    <button onClick={exportCSV} className="px-3 py-1 text-xs bg-[#6c757d] text-white rounded-sm hover:bg-[#5a6268]">匯出CSV</button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* ===== 薪資計算 Tab ===== */}
        {activeTab === 'calculate' && (
          <div className="border border-[#999] border-t-0 overflow-x-auto">
            {calculatedSalaries.length === 0 ? (
              <div className="bg-white px-4 py-12 text-center text-[#999] text-sm">
                請選擇月份和員工後，點擊「計算薪資」按鈕
              </div>
            ) : (
              <table className="w-full text-[11px] border-collapse bg-white">
                <thead>
                  <tr className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0]">
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">員工編號</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">姓名</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">類型</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">出勤天數</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">總工時</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">加班工時</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">基本薪資</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">加班費</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">假日加給</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">勞保扣除</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">健保扣除</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold bg-[#ffffcc]">實發薪資</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {calculatedSalaries.map(s => (
                    <tr key={s.employeeId} className="hover:bg-[#fafafa]">
                      <td className="border border-[#999] px-2 py-1 text-center font-mono">{s.employeeId}</td>
                      <td className="border border-[#999] px-2 py-1">{s.employeeName}</td>
                      <td className="border border-[#999] px-2 py-1 text-center">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-sm ${s.employeeType === '時薪制' ? 'bg-[#e0f0ff] text-[#0055aa]' : 'bg-[#e8ffe8] text-[#006600]'}`}>{s.employeeType}</span>
                      </td>
                      <td className="border border-[#999] px-2 py-1 text-center">{s.workDays}</td>
                      <td className="border border-[#999] px-2 py-1 text-center">{s.totalHours.toFixed(1)}</td>
                      <td className="border border-[#999] px-2 py-1 text-center">{s.overtimeHours > 0 ? <span className="text-[#cc0000] font-bold">{s.overtimeHours.toFixed(1)}</span> : '0.0'}</td>
                      <td className="border border-[#999] px-2 py-1 text-right">${s.baseSalary.toLocaleString()}</td>
                      <td className="border border-[#999] px-2 py-1 text-right">{s.overtimePay > 0 ? <span className="text-[#cc6600]">${s.overtimePay.toLocaleString()}</span> : '$0'}</td>
                      <td className="border border-[#999] px-2 py-1 text-right">{s.holidayPay > 0 ? <span className="text-[#cc0000]">${s.holidayPay.toLocaleString()}</span> : '$0'}</td>
                      <td className="border border-[#999] px-2 py-1 text-right text-[#999]">${s.laborInsurance.toLocaleString()}</td>
                      <td className="border border-[#999] px-2 py-1 text-right text-[#999]">${s.healthInsurance.toLocaleString()}</td>
                      <td className="border border-[#999] px-2 py-1 text-right font-bold bg-[#ffffcc]">${s.netSalary.toLocaleString()}</td>
                      <td className="border border-[#999] px-2 py-1 text-center">
                        <div className="flex gap-1 justify-center">
                            <button onClick={() => previewPayslip(s)} className="text-[10px] bg-[#4a6fa5] text-white px-2 py-0.5 rounded-sm hover:bg-[#3a5f95]">預覽</button>
                          <button onClick={() => exportPayslipPDF(s)} className="text-[10px] bg-[#28a745] text-white px-2 py-0.5 rounded-sm hover:bg-[#218838]">匯出</button>
                          <button onClick={() => printPayslip(s)} className="text-[10px] bg-[#6c757d] text-white px-2 py-0.5 rounded-sm hover:bg-[#5a6268]">列印</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {/* 合計行 */}
                  <tr className="bg-[#e0e0e0] font-bold">
                    <td colSpan={3} className="border border-[#999] px-2 py-1.5 text-right">合計</td>
                    <td className="border border-[#999] px-2 py-1.5 text-center">{calculatedSalaries.reduce((t, s) => t + s.workDays, 0)}</td>
                    <td className="border border-[#999] px-2 py-1.5 text-center">{calculatedSalaries.reduce((t, s) => t + s.totalHours, 0).toFixed(1)}</td>
                    <td className="border border-[#999] px-2 py-1.5 text-center">{calculatedSalaries.reduce((t, s) => t + s.overtimeHours, 0).toFixed(1)}</td>
                    <td className="border border-[#999] px-2 py-1.5 text-right">${calculatedSalaries.reduce((t, s) => t + s.baseSalary, 0).toLocaleString()}</td>
                    <td className="border border-[#999] px-2 py-1.5 text-right">${calculatedSalaries.reduce((t, s) => t + s.overtimePay, 0).toLocaleString()}</td>
                    <td className="border border-[#999] px-2 py-1.5 text-right">${calculatedSalaries.reduce((t, s) => t + s.holidayPay, 0).toLocaleString()}</td>
                    <td className="border border-[#999] px-2 py-1.5 text-right">${calculatedSalaries.reduce((t, s) => t + s.laborInsurance, 0).toLocaleString()}</td>
                    <td className="border border-[#999] px-2 py-1.5 text-right">${calculatedSalaries.reduce((t, s) => t + s.healthInsurance, 0).toLocaleString()}</td>
                    <td className="border border-[#999] px-2 py-1.5 text-right bg-[#ffffcc]">${calculatedSalaries.reduce((t, s) => t + s.netSalary, 0).toLocaleString()}</td>
                    <td className="border border-[#999] px-2 py-1.5"></td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ===== 薪資條 Tab ===== */}
        {activeTab === 'payslip' && (
          <div className="border border-[#999] border-t-0 bg-white p-4">
            {calculatedSalaries.length === 0 ? (
              <div className="text-center text-[#999] py-12 text-sm">請先在「薪資計算」頁籤計算薪資後，再查看薪資條</div>
            ) : (
              <div className="space-y-6">
                {calculatedSalaries.map(s => (
                  <div key={s.employeeId} className="border border-[#999] rounded-sm overflow-hidden">
                    <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] px-4 py-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#333]">薪資條 - {s.employeeName} ({s.employeeId}) - {s.period}</span>
                      <button onClick={() => printPayslip(s)} className="text-[10px] bg-[#4a6fa5] text-white px-3 py-1 rounded-sm hover:bg-[#3a5f95]">列印薪資條</button>
                    </div>
                    <div className="p-4">
                      <table className="w-full text-[11px] border-collapse mb-3">
                        <tbody>
                          <tr>
                            <th className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 text-left w-28">員工編號</th>
                            <td className="border border-[#ccc] px-2 py-1">{s.employeeId}</td>
                            <th className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 text-left w-28">姓名</th>
                            <td className="border border-[#ccc] px-2 py-1">{s.employeeName}</td>
                            <th className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 text-left w-28">類型</th>
                            <td className="border border-[#ccc] px-2 py-1">{s.employeeType}</td>
                          </tr>
                          <tr>
                            <th className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 text-left">出勤天數</th>
                            <td className="border border-[#ccc] px-2 py-1">{s.workDays} 天</td>
                            <th className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 text-left">總工時</th>
                            <td className="border border-[#ccc] px-2 py-1">{s.totalHours.toFixed(1)} h</td>
                            <th className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 text-left">加班工時</th>
                            <td className="border border-[#ccc] px-2 py-1 text-[#cc0000]">{s.overtimeHours.toFixed(1)} h</td>
                          </tr>
                        </tbody>
                      </table>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-xs font-bold text-[#333] mb-1 bg-[#e8f0ff] px-2 py-1 border-l-4 border-[#4a6fa5]">應發項目</div>
                          <table className="w-full text-[11px] border-collapse">
                            <tbody>
                              <tr><td className="border border-[#ccc] px-2 py-1">基本薪資</td><td className="border border-[#ccc] px-2 py-1 text-right">${s.baseSalary.toLocaleString()}</td></tr>
                              <tr><td className="border border-[#ccc] px-2 py-1">加班費</td><td className="border border-[#ccc] px-2 py-1 text-right text-[#cc6600]">${s.overtimePay.toLocaleString()}</td></tr>
                              <tr><td className="border border-[#ccc] px-2 py-1">國定假日加給</td><td className="border border-[#ccc] px-2 py-1 text-right text-[#cc0000]">${s.holidayPay.toLocaleString()}</td></tr>
                              <tr className="bg-[#f0f0f0] font-bold"><td className="border border-[#ccc] px-2 py-1">應發合計</td><td className="border border-[#ccc] px-2 py-1 text-right">${(s.baseSalary + s.overtimePay + s.holidayPay).toLocaleString()}</td></tr>
                            </tbody>
                          </table>
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#333] mb-1 bg-[#fff0f0] px-2 py-1 border-l-4 border-[#cc0000]">扣除項目</div>
                          <table className="w-full text-[11px] border-collapse">
                            <tbody>
                              <tr><td className="border border-[#ccc] px-2 py-1">勞保自付額</td><td className="border border-[#ccc] px-2 py-1 text-right">${s.laborInsurance.toLocaleString()}</td></tr>
                              <tr><td className="border border-[#ccc] px-2 py-1">健保自付額</td><td className="border border-[#ccc] px-2 py-1 text-right">${s.healthInsurance.toLocaleString()}</td></tr>
                              <tr className="bg-[#f0f0f0] font-bold"><td className="border border-[#ccc] px-2 py-1">扣除合計</td><td className="border border-[#ccc] px-2 py-1 text-right">${s.deductions.toLocaleString()}</td></tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                      <div className="mt-3 text-right text-base font-bold text-[#333] border-t-2 border-[#333] pt-2">
                        實發薪資：<span className="text-[#006600]">NT$ {s.netSalary.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===== 薪資記錄 Tab ===== */}
        {activeTab === 'history' && (
          <div className="border border-[#999] border-t-0 overflow-x-auto">
            {filteredRecords.length === 0 ? (
              <div className="bg-white px-4 py-12 text-center text-[#999] text-sm">暫無薪資記錄，請先計算並儲存薪資</div>
            ) : (
              <table className="w-full text-[11px] border-collapse bg-white">
                <thead>
                  <tr className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0]">
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">記錄編號</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">員工編號</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">月份</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">基本薪資</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">加班費</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">假日加給</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">扣除</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold bg-[#ffffcc]">實發</th>
                    <th className="border border-[#999] px-2 py-1.5 text-[#333] font-bold">建立時間</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map(r => (
                    <tr key={r.id} className="hover:bg-[#fafafa]">
                      <td className="border border-[#999] px-2 py-1 text-[10px] font-mono">{r.id.substring(0, 20)}</td>
                      <td className="border border-[#999] px-2 py-1 text-center">{r.employeeId}</td>
                      <td className="border border-[#999] px-2 py-1 text-center">{r.period}</td>
                      <td className="border border-[#999] px-2 py-1 text-right">${r.baseSalary.toLocaleString()}</td>
                      <td className="border border-[#999] px-2 py-1 text-right">${r.overtimePay.toLocaleString()}</td>
                      <td className="border border-[#999] px-2 py-1 text-right">${r.holidayPay.toLocaleString()}</td>
                      <td className="border border-[#999] px-2 py-1 text-right">${r.deductions.toLocaleString()}</td>
                      <td className="border border-[#999] px-2 py-1 text-right font-bold bg-[#ffffcc]">${r.netSalary.toLocaleString()}</td>
                      <td className="border border-[#999] px-2 py-1 text-[10px] text-[#666]">{new Date(r.createdAt).toLocaleString('zh-TW')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ===== 薪資參數 Tab ===== */}
        {activeTab === 'settings' && (
          <div className="border border-[#999] border-t-0 bg-white p-4">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <div className="text-xs font-bold text-[#333] mb-2 bg-[#e8f0ff] px-2 py-1 border-l-4 border-[#4a6fa5]">勞基法薪資規定（2026年）</div>
                <table className="w-full text-[11px] border-collapse">
                  <tbody>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold w-40">基本工資（月薪）</td><td className="border border-[#ccc] px-2 py-1">NT$ {LABOR_LAW_2026.minMonthlyWage.toLocaleString()}</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">基本工資（時薪）</td><td className="border border-[#ccc] px-2 py-1">NT$ {LABOR_LAW_2026.minHourlyWage}</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">每日正常工時</td><td className="border border-[#ccc] px-2 py-1">{LABOR_LAW_2026.regularHoursPerDay} 小時</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">每週正常工時</td><td className="border border-[#ccc] px-2 py-1">{LABOR_LAW_2026.regularHoursPerWeek} 小時</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">每月加班上限</td><td className="border border-[#ccc] px-2 py-1">{46} 小時</td></tr>
                  </tbody>
                </table>
              </div>
              <div>
                <div className="text-xs font-bold text-[#333] mb-2 bg-[#fff0e0] px-2 py-1 border-l-4 border-[#cc6600]">加班費計算標準</div>
                <table className="w-full text-[11px] border-collapse">
                  <tbody>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold w-40">平日加班前2小時</td><td className="border border-[#ccc] px-2 py-1">時薪 × {LABOR_LAW_2026.overtimeLimit2}</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">平日加班後2小時</td><td className="border border-[#ccc] px-2 py-1">時薪 × {LABOR_LAW_2026.overtimeLimit4}</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">休息日加班前2小時</td><td className="border border-[#ccc] px-2 py-1">時薪 × {LABOR_LAW_2026.restDayOvertimeFirst2}</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">休息日加班後6小時</td><td className="border border-[#ccc] px-2 py-1">時薪 × {LABOR_LAW_2026.restDayOvertimeAfter2}</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">國定假日出勤</td><td className="border border-[#ccc] px-2 py-1 text-[#cc0000] font-bold">加倍發給工資（勞基法§39）</td></tr>
                  </tbody>
                </table>
              </div>
              <div>
                <div className="text-xs font-bold text-[#333] mb-2 bg-[#e8ffe8] px-2 py-1 border-l-4 border-[#006600]">社會保險扣除比例</div>
                <table className="w-full text-[11px] border-collapse">
                  <tbody>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold w-40">勞保自付額</td><td className="border border-[#ccc] px-2 py-1">約薪資 2.3%</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">健保自付額</td><td className="border border-[#ccc] px-2 py-1">約薪資 1.52%</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">勞退提撥（雇主）</td><td className="border border-[#ccc] px-2 py-1">薪資 6%（不從薪資扣除）</td></tr>
                  </tbody>
                </table>
              </div>
              <div>
                <div className="text-xs font-bold text-[#333] mb-2 bg-[#f0e8ff] px-2 py-1 border-l-4 border-[#6633cc]">超時轉代休規則</div>
                <table className="w-full text-[11px] border-collapse">
                  <tbody>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold w-40">適用對象</td><td className="border border-[#ccc] px-2 py-1">正職人員</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">轉換門檻</td><td className="border border-[#ccc] px-2 py-1">單日工時超過 {LABOR_LAW_2026.compDayThreshold} 小時</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">轉換方式</td><td className="border border-[#ccc] px-2 py-1">超出部分可選擇轉為代休或領取加班費</td></tr>
                    <tr><td className="border border-[#ccc] bg-[#f0f0f0] px-2 py-1 font-bold">代休期限</td><td className="border border-[#ccc] px-2 py-1">依勞基法規定，應於加班日起6個月內休完</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mt-4 text-[10px] text-[#666] bg-[#f8f8f8] border border-[#ccc] p-3 rounded-sm">
              <p className="font-bold text-[#333] mb-1">注意事項：</p>
              <p>*本系統薪資計算依據勞動基準法相關規定，勞健保扣除比例為簡化計算，實際金額請依勞動部及衛福部公告之投保薪資分級表為準。</p>
              <p>*正職員工基本月薪不得低於基本工資 NT$ {LABOR_LAW_2026.minMonthlyWage.toLocaleString()}。</p>
              <p>*時薪制人員時薪不得低於 NT$ {LABOR_LAW_2026.minHourlyWage}。</p>
              <p>*公司內部文件，禁止外洩。</p>
            </div>
          </div>
        )}

        {/* ===== 薪資明細彈窗 ===== */}
        {showPayslip && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
            <div className="bg-white rounded-sm shadow-xl max-w-3xl w-full max-h-[80vh] overflow-auto m-4">
              <div className="bg-[#4a6fa5] text-white px-4 py-2 flex items-center justify-between sticky top-0 z-10">
                <span className="text-sm font-bold">薪資明細 - {calculatedSalaries.find(s => s.employeeId === showPayslip)?.employeeName}</span>
                <button onClick={() => setShowPayslip(null)} className="px-3 py-1 text-xs bg-transparent text-white border border-white/50 rounded-sm hover:bg-white/20">關閉</button>
              </div>
              <div className="p-4">
                {(() => {
                  const salary = calculatedSalaries.find(s => s.employeeId === showPayslip);
                  if (!salary) return <div className="text-center text-[#999]">無資料</div>;
                  return (
                    <>
                      <div className="text-xs font-bold text-[#333] mb-2">每日出勤明細</div>
                      {salary.dailyDetails.length === 0 ? (
                        <div className="text-center text-[#999] py-4 text-sm">本月無出勤記錄</div>
                      ) : (
                        <table className="w-full text-[10px] border-collapse mb-4">
                          <thead>
                            <tr className="bg-[#e8e8e8]">
                              <th className="border border-[#999] px-2 py-1">日期</th>
                              <th className="border border-[#999] px-2 py-1">日期類型</th>
                              <th className="border border-[#999] px-2 py-1">班別</th>
                              <th className="border border-[#999] px-2 py-1">工時</th>
                              <th className="border border-[#999] px-2 py-1">基本薪</th>
                              <th className="border border-[#999] px-2 py-1">加班費</th>
                              <th className="border border-[#999] px-2 py-1">假日加給</th>
                              <th className="border border-[#999] px-2 py-1">小計</th>
                            </tr>
                          </thead>
                          <tbody>
                            {salary.dailyDetails.map((d: any, i: number) => (
                              <tr key={i} className={d.dayType.includes('國定') || d.dayType === 'holiday' ? 'bg-[#fff0f0]' : d.dayType === 'restday' ? 'bg-[#f0f5ff]' : ''}>
                                <td className="border border-[#999] px-2 py-0.5 text-center">{d.date}</td>
                                <td className="border border-[#999] px-2 py-0.5 text-center">{d.dayType}</td>
                                <td className="border border-[#999] px-2 py-0.5 text-center">{d.shiftType}</td>
                                <td className="border border-[#999] px-2 py-0.5 text-center">{d.hours}h</td>
                                <td className="border border-[#999] px-2 py-0.5 text-right">${d.basePay.toLocaleString()}</td>
                                <td className="border border-[#999] px-2 py-0.5 text-right">${d.overtimePay.toLocaleString()}</td>
                                <td className="border border-[#999] px-2 py-0.5 text-right">${d.holidayPay.toLocaleString()}</td>
                                <td className="border border-[#999] px-2 py-0.5 text-right font-bold">${d.total.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                      <div className="text-right text-sm font-bold border-t-2 border-[#333] pt-2">
                        實發薪資：<span className="text-[#006600]">NT$ {salary.netSalary.toLocaleString()}</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </div>
    </SystemLayout>
  );
}
