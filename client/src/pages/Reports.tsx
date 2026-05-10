/**
 * 費用報表頁面 - 仿原始考勤管理系統風格
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';

interface Employee {
  id: string;
  name: string;
  position: string;
  hourlyRate: number;
}

interface CostReport {
  employeeId: string;
  employeeName: string;
  position: string;
  totalHours: number;
  hourlyRate: number;
  totalCost: number;
  fcSupportHours: number; // FC支援時數
  fcSupportCost: number; // 他店支援費用（B）
}

export default function Reports() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [startDate, setStartDate] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [reports, setReports] = useState<CostReport[]>([]);
  const [totalCost, setTotalCost] = useState(0);
  const [totalHours, setTotalHours] = useState(0);
  const [totalFcSupportCost, setTotalFcSupportCost] = useState(0);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    
    if (currentUser.role !== 'admin') {
      toast.error('您沒有權限訪問此頁面');
      setLocation('/dashboard');
      return;
    }
    
    setUser(currentUser);
  }, [setLocation]);

  const generateReport = () => {
    const employees: Employee[] = JSON.parse(localStorage.getItem('employees') || '[]');
    const schedules = JSON.parse(localStorage.getItem('schedules') || '[]');

    const filteredSchedules = schedules.filter(
      (s: any) => s.date >= startDate && s.date <= endDate
    );

    const costMap = new Map<string, CostReport>();

    filteredSchedules.forEach((schedule: any) => {
      const employee = employees.find((e) => e.id === schedule.employeeId);
      if (!employee) return;

      if (!costMap.has(employee.id)) {
        costMap.set(employee.id, {
          employeeId: employee.id,
          employeeName: employee.name,
          position: employee.position,
          totalHours: 0,
          hourlyRate: employee.hourlyRate,
          totalCost: 0,
          fcSupportHours: 0,
          fcSupportCost: 0,
        });
      }

      const report = costMap.get(employee.id)!;
      report.totalHours += schedule.hours;
      report.totalCost = report.totalHours * report.hourlyRate;
      
      // 計算他店支援費用（B）
      const fcTypes = ['FC支援', 'FC駐店輔導', '休息日FC支援'];
      if (fcTypes.includes(schedule.shiftType)) {
        report.fcSupportHours += schedule.hours;
        report.fcSupportCost = report.fcSupportHours * report.hourlyRate;
      }
    });

    const reportArray = Array.from(costMap.values());
    setReports(reportArray);
    setTotalCost(reportArray.reduce((sum, r) => sum + r.totalCost, 0));
    setTotalHours(reportArray.reduce((sum, r) => sum + r.totalHours, 0));
    setTotalFcSupportCost(reportArray.reduce((sum, r) => sum + r.fcSupportCost, 0));
    toast.success('報表已生成');
  };

  const handleExportCSV = () => {
    if (reports.length === 0) {
      toast.error('請先生成報表');
      return;
    }
    let csv = '\uFEFF員工編號,員工姓名,職位,總工時,時薪,總費用,他店支援時數,他店支援費用(B)\n';
    reports.forEach((r) => {
      csv += `${r.employeeId},${r.employeeName},${r.position},${r.totalHours.toFixed(1)},${r.hourlyRate},${r.totalCost.toFixed(2)},${r.fcSupportHours.toFixed(1)},${r.fcSupportCost.toFixed(2)}\n`;
    });
    csv += `\n合計,,,${totalHours.toFixed(1)},,${totalCost.toFixed(2)},,${totalFcSupportCost.toFixed(2)}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `費用報表_${startDate}_${endDate}.csv`;
    link.click();
    toast.success('CSV已導出');
  };

  if (!user) return null;

  return (
    <SystemLayout activeMenu="system" activeSubMenu="/reports">
      <div className="max-w-6xl mx-auto">
        {/* 標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm">
          <span className="text-sm font-bold">當週人事費用推估參考</span>
        </div>

        {/* 查詢條件 */}
        <div className="bg-white border border-[#999] border-t-0 p-3">
          <div className="flex items-center gap-4 flex-wrap mb-2">
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#333] font-medium">營業日期：</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              />
              <span className="text-xs text-[#666]">~</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              />
            </div>
            <button
              onClick={generateReport}
              className="px-3 py-1 text-xs bg-[#4a6fa5] text-white border border-[#3a5f95] rounded-sm hover:bg-[#3a5f95] font-medium"
            >
              生成報表
            </button>
            <button
              onClick={handleExportCSV}
              className="px-3 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333] font-medium"
            >
              導出 CSV
            </button>
          </div>
          <div className="text-[10px] text-[#666]">
            <span>店號/店名：100001 / 總部</span>
            <span className="ml-4">製表日期：{new Date().toLocaleString('zh-TW')}</span>
          </div>
        </div>

        {/* 報表表格 */}
        <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-[#e8e8e8]">
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  員工編號
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  姓名
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  職位
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-center">
                  總工時
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-center">
                  時薪
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-center">
                  費用小記
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-center">
                  他店支援時數
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-center">
                  他店支援費用(B)
                </th>
              </tr>
            </thead>
            <tbody>
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="border border-[#ccc] px-4 py-8 text-center text-[#999]">
                    請選擇日期範圍並點擊「生成報表」
                  </td>
                </tr>
              ) : (
                reports.map((r, idx) => (
                  <tr
                    key={r.employeeId}
                    className={`hover:bg-[#e8f0ff] ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'
                    }`}
                  >
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] font-mono">
                      {r.employeeId}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                      {r.employeeName}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                      {r.position}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center">
                      {r.totalHours.toFixed(1)}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center">
                      {r.hourlyRate}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center font-semibold">
                      {r.totalCost.toFixed(0)}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center">
                      {r.fcSupportHours.toFixed(1)}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center font-semibold">
                      {r.fcSupportCost.toFixed(0)}
                    </td>
                  </tr>
                ))
              )}
              {reports.length > 0 && (
                <>
                  <tr className="bg-[#e8e8e8] font-semibold">
                    <td colSpan={3} className="border border-[#ccc] px-3 py-2 text-[#333]">
                      全店工時費用(A1+B1)
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center">
                      {totalHours.toFixed(1)}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center">
                      -
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center">
                      {totalCost.toFixed(0)}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center">
                      -
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333] text-center">
                      {totalFcSupportCost.toFixed(0)}
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* 底部說明 */}
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]">
          <p>*報表僅計算在本店上班的排班排班類工時(非審核工時)。</p>
          <p>*單一門市上班才計算加班工時。補假位名額計算於本單位發生工時×平均時薪（不計算假日加班費用）。</p>
          <p>*正職員工休息日、例假日、國定假日未上班均須納入人事費用參考。</p>
          <p className="mt-1 text-[#cc0000]">*公司內部文件，禁止翻拍。</p>
        </div>
      </div>
    </SystemLayout>
  );
}
