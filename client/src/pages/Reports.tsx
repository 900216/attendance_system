/**
 * 費用報表頁面
 * 功能：費用估算、工時統計、報表生成和導出
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';
import {
  ChevronLeft,
  Download,
  BarChart3,
  TrendingUp,
  FileText,
  Calendar,
} from 'lucide-react';

interface Employee {
  id: string;
  name: string;
  position: string;
  hourlyRate: number;
}

interface Schedule {
  employeeId: string;
  date: string;
  hours: number;
}

interface CostReport {
  employeeId: string;
  employeeName: string;
  position: string;
  totalHours: number;
  hourlyRate: number;
  totalCost: number;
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

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);
  }, [setLocation]);

  const generateReport = () => {
    const employees: Employee[] = JSON.parse(localStorage.getItem('employees') || '[]');
    const schedules: Schedule[] = JSON.parse(localStorage.getItem('schedules') || '[]');

    // 過濾日期範圍內的排班
    const filteredSchedules = schedules.filter(
      (s) => s.date >= startDate && s.date <= endDate
    );

    // 按員工分組計算
    const costMap = new Map<string, CostReport>();

    filteredSchedules.forEach((schedule) => {
      const employee = employees.find((e) => e.id === schedule.employeeId);
      if (!employee) return;

      const key = employee.id;
      if (!costMap.has(key)) {
        costMap.set(key, {
          employeeId: employee.id,
          employeeName: employee.name,
          position: employee.position,
          totalHours: 0,
          hourlyRate: employee.hourlyRate,
          totalCost: 0,
        });
      }

      const report = costMap.get(key)!;
      report.totalHours += schedule.hours;
      report.totalCost = report.totalHours * report.hourlyRate;
    });

    const reportArray = Array.from(costMap.values());
    setReports(reportArray);

    const total = reportArray.reduce((sum, r) => sum + r.totalCost, 0);
    const hours = reportArray.reduce((sum, r) => sum + r.totalHours, 0);

    setTotalCost(total);
    setTotalHours(hours);

    toast.success('報表已生成');
  };

  const handleExportCSV = () => {
    if (reports.length === 0) {
      toast.error('請先生成報表');
      return;
    }

    let csv = '員工編號,員工姓名,職位,總工時,時薪,總費用\n';
    reports.forEach((report) => {
      csv += `${report.employeeId},${report.employeeName},${report.position},${report.totalHours.toFixed(1)},${report.hourlyRate.toFixed(0)},${report.totalCost.toFixed(2)}\n`;
    });
    csv += `\n總計,,,${totalHours.toFixed(1)},,${totalCost.toFixed(2)}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `費用報表_${startDate}_${endDate}.csv`
    );
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success('報表已導出');
  };

  const handleExportJSON = () => {
    if (reports.length === 0) {
      toast.error('請先生成報表');
      return;
    }

    const data = {
      reportDate: new Date().toISOString(),
      dateRange: { startDate, endDate },
      summary: {
        totalEmployees: reports.length,
        totalHours,
        totalCost,
      },
      details: reports,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `費用報表_${startDate}_${endDate}.json`
    );
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success('報表已導出');
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 頂部導航 */}
      <header className="bg-card border-b border-border px-8 py-4 flex items-center gap-4">
        <button
          onClick={() => setLocation('/dashboard')}
          className="p-2 hover:bg-secondary rounded-md transition-colors"
        >
          <ChevronLeft size={24} className="text-foreground" />
        </button>
        <h1 className="text-2xl font-bold text-foreground">費用報表</h1>
      </header>

      <div className="p-8 max-w-6xl mx-auto">
        {/* 報表生成控制 */}
        <Card className="p-6 mb-6 border-border/50">
          <h2 className="text-lg font-semibold text-foreground mb-4">報表生成</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                開始日期
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                結束日期
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <Button
              onClick={generateReport}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <BarChart3 size={18} className="mr-2" />
              生成報表
            </Button>
            <Button
              onClick={handleExportCSV}
              variant="outline"
              className="border-border"
            >
              <Download size={18} className="mr-2" />
              導出 CSV
            </Button>
          </div>
          <div className="mt-4 flex gap-2">
            <Button
              onClick={handleExportJSON}
              variant="outline"
              className="border-border"
            >
              <Download size={18} className="mr-2" />
              導出 JSON
            </Button>
          </div>
        </Card>

        {/* 報表摘要 */}
        {reports.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <Card className="p-6 border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">員工人數</p>
                    <p className="text-3xl font-bold text-foreground">{reports.length}</p>
                  </div>
                  <FileText size={32} className="text-primary/20" />
                </div>
              </Card>

              <Card className="p-6 border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">總工時</p>
                    <p className="text-3xl font-bold text-foreground">
                      {totalHours.toFixed(1)}h
                    </p>
                  </div>
                  <Calendar size={32} className="text-accent/20" />
                </div>
              </Card>

              <Card className="p-6 border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">總費用</p>
                    <p className="text-3xl font-bold text-foreground">
                      ${totalCost.toFixed(2)}
                    </p>
                  </div>
                  <TrendingUp size={32} className="text-primary/20" />
                </div>
              </Card>
            </div>

            {/* 詳細報表 */}
            <Card className="border-border/50">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border/30 bg-secondary/30">
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        員工編號
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        姓名
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        職位
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        總工時
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        時薪
                      </th>
                      <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">
                        總費用
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report) => (
                      <tr
                        key={report.employeeId}
                        className="border-b border-border/30 hover:bg-secondary/20 transition-colors"
                      >
                        <td className="px-6 py-3 text-foreground font-medium">
                          {report.employeeId}
                        </td>
                        <td className="px-6 py-3 text-foreground">{report.employeeName}</td>
                        <td className="px-6 py-3 text-foreground">{report.position}</td>
                        <td className="px-6 py-3 text-foreground">
                          {report.totalHours.toFixed(1)}h
                        </td>
                        <td className="px-6 py-3 text-foreground">
                          ${report.hourlyRate.toFixed(0)}/h
                        </td>
                        <td className="px-6 py-3 text-foreground font-semibold">
                          ${report.totalCost.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-secondary/30 font-semibold">
                      <td colSpan={3} className="px-6 py-3 text-foreground">
                        合計
                      </td>
                      <td className="px-6 py-3 text-foreground">
                        {totalHours.toFixed(1)}h
                      </td>
                      <td colSpan={1} className="px-6 py-3 text-foreground" />
                      <td className="px-6 py-3 text-foreground">
                        ${totalCost.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}

        {/* 空狀態 */}
        {reports.length === 0 && (
          <Card className="p-12 border-border/50 text-center">
            <BarChart3 size={48} className="mx-auto mb-4 text-muted-foreground/50" />
            <p className="text-muted-foreground mb-4">
              請選擇日期範圍並點擊「生成報表」以查看費用統計
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
