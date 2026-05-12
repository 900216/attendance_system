/**
 * 出勤管理頁面 - 仿原始考勤管理系統風格
 * 功能：出勤記錄查詢、簽到簽退管理
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';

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
      <div className="max-w-6xl mx-auto">
        {/* 標題區 */}
        <div className="bg-[#fde68a] text-gray-800 px-4 py-2 rounded-t-sm border border-[#fcd34d]">
          <span className="text-sm font-bold">簽到/簽退</span>
        </div>

        {/* 快速簽到簽退 */}
        <div className="bg-white border border-[#999] border-t-0 p-4 mb-0">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#333] font-medium">目前帳號：</span>
              <span className="text-xs text-[#333] font-bold">{user.id}</span>
              <span className="text-xs text-[#666]">({user.name})</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#333] font-medium">目前時間：</span>
              <span className="text-xs text-[#333] font-bold">
                {new Date().toLocaleString('zh-TW')}
              </span>
            </div>
            <div className="flex gap-2 ml-auto">
              <button
                onClick={handleCheckIn}
                className="px-4 py-1.5 text-xs bg-[#28a745] text-white border border-[#1e7e34] rounded-sm hover:bg-[#218838] font-medium"
              >
                簽到
              </button>
              <button
                onClick={handleCheckOut}
                className="px-4 py-1.5 text-xs bg-[#dc3545] text-white border border-[#c82333] rounded-sm hover:bg-[#c82333] font-medium"
              >
                簽退
              </button>
            </div>
          </div>
        </div>

        {/* 查詢條件 */}
        <div className="bg-[#f0f0f0] border border-[#999] border-t-0 p-3">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#333] font-medium">開始日期：</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#333] font-medium">結束日期：</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#333] font-medium">員工編號：</label>
              <input
                type="text"
                value={filterEmployee}
                onChange={(e) => setFilterEmployee(e.target.value)}
                placeholder="篩選員工"
                className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333] w-32"
              />
            </div>
            <button
              onClick={loadRecords}
              className="px-3 py-1 text-xs bg-[#fde68a] text-gray-800 border border-[#fcd34d] rounded-sm hover:bg-[#fcd34d] font-medium"
            >
              查詢
            </button>
          </div>
        </div>

        {/* 出勤記錄表格 */}
        <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-[#e8e8e8]">
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  員工編號
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  日期
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  簽到時間
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  簽退時間
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  工時
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  狀態
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="border border-[#ccc] px-4 py-8 text-center text-[#999]">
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
                      className={`border-b border-[#e0e0e0] hover:bg-[#e8f0ff] ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'
                      }`}
                    >
                      <td className="border border-[#ccc] px-3 py-2 text-[#333] font-mono">
                        {record.employeeId}
                      </td>
                      <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                        {record.date}
                      </td>
                      <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                        {record.checkInTime || '-'}
                      </td>
                      <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                        {record.checkOutTime || '-'}
                      </td>
                      <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                        {hours}
                      </td>
                      <td className="border border-[#ccc] px-3 py-2">
                        <span
                          className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${
                            record.checkOutTime
                              ? 'bg-[#d4edda] text-[#155724] border border-[#28a745]'
                              : 'bg-[#fff3cd] text-[#856404] border border-[#ffc107]'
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

        {/* 統計區域 */}
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2">
          <div className="flex items-center gap-6 text-[11px] text-[#333]">
            <span>
              <strong>總記錄數：</strong>
              {filteredRecords.length}
            </span>
            <span>
              <strong>已簽退：</strong>
              {filteredRecords.filter((r) => r.checkOutTime).length}
            </span>
            <span>
              <strong>未簽退：</strong>
              {filteredRecords.filter((r) => !r.checkOutTime).length}
            </span>
          </div>
        </div>
      </div>
    </SystemLayout>
  );
}
