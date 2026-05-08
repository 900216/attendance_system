/**
 * 出勤管理頁面 - 科技感設計
 * 功能：出勤記錄查詢、簽到簽退管理
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  checkInTime?: string;
  checkOutTime?: string;
  status: string;
}

export default function Attendance() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [startDate, setStartDate] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [filterEmployee, setFilterEmployee] = useState('');

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);
    loadRecords();
  }, [setLocation]);

  const loadRecords = () => {
    const data = localStorage.getItem('attendance');
    if (data) {
      setRecords(JSON.parse(data));
    }
  };

  const handleCheckIn = () => {
    const now = new Date().toTimeString().split(' ')[0];
    const today = new Date().toISOString().split('T')[0];
    const existing = records.find(
      (r) => r.employeeId === user.id && r.date === today && !r.checkOutTime
    );
    if (existing) {
      toast.error('今日已簽到，尚未簽退');
      return;
    }
    const newRecord: AttendanceRecord = {
      id: Date.now().toString(),
      employeeId: user.id,
      date: today,
      checkInTime: now,
      status: 'present',
    };
    const updated = [...records, newRecord];
    localStorage.setItem('attendance', JSON.stringify(updated));
    setRecords(updated);
    toast.success(`簽到成功：${now}`);
  };

  const handleCheckOut = () => {
    const now = new Date().toTimeString().split(' ')[0];
    const today = new Date().toISOString().split('T')[0];
    const idx = records.findIndex(
      (r) => r.employeeId === user.id && r.date === today && !r.checkOutTime
    );
    if (idx === -1) {
      toast.error('今日尚未簽到或已簽退');
      return;
    }
    const updated = [...records];
    updated[idx] = { ...updated[idx], checkOutTime: now };
    localStorage.setItem('attendance', JSON.stringify(updated));
    setRecords(updated);
    toast.success(`簽退成功：${now}`);
  };

  const filteredRecords = records.filter((r) => {
    const dateMatch = r.date >= startDate && r.date <= endDate;
    const empMatch = filterEmployee
      ? r.employeeId.includes(filterEmployee)
      : true;
    return dateMatch && empMatch;
  });

  if (!user) return null;

  return (
    <SystemLayout activeMenu="attendance" activeSubMenu="/attendance">
      <div className="max-w-7xl mx-auto space-y-6 p-4">
        {/* 標題 */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            簽到/簽退管理
          </h1>
        </div>

        {/* 快速簽到簽退卡片 */}
        <Card className="border-2 border-blue-500/30 bg-white/80 backdrop-blur-sm hover:border-blue-500/50 transition-all">
          <CardHeader className="pb-4 border-b border-blue-500/20">
            <CardTitle className="text-lg text-blue-600">快速簽到簽退</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <p className="text-sm text-gray-600 mb-2">目前帳號</p>
                <p className="text-lg font-bold text-gray-800">{user.id} ({user.name})</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-2">目前時間</p>
                <p className="text-lg font-bold text-gray-800">
                  {new Date().toLocaleString('zh-TW')}
                </p>
              </div>
            </div>
            <div className="flex gap-4 flex-wrap">
              <Button
                onClick={handleCheckIn}
                className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-semibold shadow-lg"
              >
                簽到
              </Button>
              <Button
                onClick={handleCheckOut}
                className="bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white font-semibold shadow-lg"
              >
                簽退
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 查詢條件卡片 */}
        <Card className="border-2 border-blue-500/30 bg-white/80 backdrop-blur-sm hover:border-blue-500/50 transition-all">
          <CardHeader className="pb-4 border-b border-blue-500/20">
            <CardTitle className="text-lg text-blue-600">查詢條件</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  開始日期
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-blue-500/30 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  結束日期
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-blue-500/30 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  員工編號
                </label>
                <input
                  type="text"
                  value={filterEmployee}
                  onChange={(e) => setFilterEmployee(e.target.value)}
                  placeholder="篩選員工"
                  className="w-full px-4 py-2 border-2 border-blue-500/30 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 transition"
                />
              </div>
              <div className="flex items-end">
                <Button
                  onClick={loadRecords}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold shadow-lg"
                >
                  查詢
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 出勤記錄卡片 */}
        <Card className="border-2 border-blue-500/30 bg-white/80 backdrop-blur-sm overflow-hidden hover:border-blue-500/50 transition-all">
          <CardHeader className="pb-4 border-b border-blue-500/20">
            <CardTitle className="text-lg text-blue-600">出勤記錄</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-blue-500/20 bg-blue-50/50">
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">
                      員工編號
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">
                      日期
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">
                      簽到時間
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">
                      簽退時間
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">
                      工時
                    </th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">
                      狀態
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                        查無出勤記錄
                      </td>
                    </tr>
                  ) : (
                    filteredRecords.map((record, idx) => {
                      let hours = '-';
                      if (record.checkInTime && record.checkOutTime) {
                        const [ih, im] = record.checkInTime.split(':').map(Number);
                        const [oh, om] = record.checkOutTime.split(':').map(Number);
                        const h = oh + om / 60 - (ih + im / 60);
                        hours = h > 0 ? h.toFixed(1) + 'h' : '-';
                      }

                      return (
                        <tr
                          key={record.id}
                          className={`border-b border-blue-500/10 hover:bg-blue-50/50 transition ${
                            idx % 2 === 0 ? 'bg-white' : 'bg-blue-50/20'
                          }`}
                        >
                          <td className="px-4 py-3 font-mono text-gray-800">
                            {record.employeeId}
                          </td>
                          <td className="px-4 py-3 text-gray-800">{record.date}</td>
                          <td className="px-4 py-3 text-gray-800">
                            {record.checkInTime || '-'}
                          </td>
                          <td className="px-4 py-3 text-gray-800">
                            {record.checkOutTime || '-'}
                          </td>
                          <td className="px-4 py-3 text-gray-800">{hours}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                record.checkOutTime
                                  ? 'bg-green-100 text-green-700 border border-green-300'
                                  : 'bg-yellow-100 text-yellow-700 border border-yellow-300'
                              }`}
                            >
                              {record.checkOutTime ? '已簽退' : '已簽到'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* 統計卡片 */}
        <Card className="border-2 border-blue-500/30 bg-white/80 backdrop-blur-sm hover:border-blue-500/50 transition-all">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-4 bg-blue-50/50 rounded-lg border border-blue-200">
                <p className="text-sm text-gray-600 mb-1">總記錄數</p>
                <p className="text-2xl font-bold text-blue-600">{filteredRecords.length}</p>
              </div>
              <div className="p-4 bg-green-50/50 rounded-lg border border-green-200">
                <p className="text-sm text-gray-600 mb-1">已簽退</p>
                <p className="text-2xl font-bold text-green-600">
                  {filteredRecords.filter((r) => r.checkOutTime).length}
                </p>
              </div>
              <div className="p-4 bg-yellow-50/50 rounded-lg border border-yellow-200">
                <p className="text-sm text-gray-600 mb-1">未簽退</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {filteredRecords.filter((r) => !r.checkOutTime).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </SystemLayout>
  );
}
