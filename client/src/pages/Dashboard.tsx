/**
 * 主儀表板頁面 - 工作清單模式
 * 仿原始考勤管理系統風格
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';

interface WorkItem {
  id: string;
  title: string;
  category: string;
  dateRange: string;
  date: string;
  status: '未完成' | '已完成';
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);
  }, [setLocation]);

  // 模擬工作清單數據
  const workItems: WorkItem[] = [
    {
      id: '1',
      title: '排班作業',
      category: '排班作業',
      dateRange: getWeekRange(),
      date: new Date().toLocaleDateString('zh-TW').replace(/\//g, '/'),
      status: '未完成',
    },
    {
      id: '2',
      title: '審核作業',
      category: '審核作業',
      dateRange: '',
      date: new Date().toLocaleDateString('zh-TW').replace(/\//g, '/'),
      status: '已完成',
    },
    {
      id: '3',
      title: '盤點作業',
      category: '盤點作業',
      dateRange: getMonthRange(),
      date: new Date().toLocaleDateString('zh-TW').replace(/\//g, '/'),
      status: '已完成',
    },
  ];

  function getWeekRange() {
    const now = new Date();
    const start = new Date(now);
    start.setDate(now.getDate() - now.getDay() + 1);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const fmt = (d: Date) =>
      `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    return `${fmt(start)}~${fmt(end)}`;
  }

  function getMonthRange() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const fmt = (d: Date) =>
      `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    return `${fmt(start)}~${fmt(end)}`;
  }

  // 日曆生成
  const generateCalendar = (year: number, month: number) => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const weeks: (number | null)[][] = [];
    let currentWeek: (number | null)[] = [];

    for (let i = 0; i < firstDay; i++) {
      currentWeek.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }

    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push(null);
      }
      weeks.push(currentWeek);
    }

    return weeks;
  };

  const prevMonth = new Date(currentMonth);
  prevMonth.setMonth(prevMonth.getMonth() - 1);
  const nextMonth = new Date(currentMonth);
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  const today = new Date();

  if (!user) return null;

  return (
    <SystemLayout>
      <div className="max-w-6xl mx-auto">
        {/* 門市選擇區域 */}
        <div className="bg-white border border-[#999] rounded-sm mb-4 p-3">
          <div className="flex items-center gap-4 flex-wrap">
            <label className="text-xs text-[#333] font-medium">請選擇門市：</label>
            <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
              <option>總部</option>
              <option>北區</option>
              <option>中區</option>
              <option>南區</option>
            </select>
            <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
              <option>全部門市</option>
              <option>台北旗艦店</option>
              <option>新北門市</option>
              <option>桃園門市</option>
            </select>
            <select className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]">
              <option>100001 台北旗艦店</option>
              <option>100002 新北門市</option>
            </select>
          </div>
        </div>

        {/* 工作清單 */}
        <div className="bg-white border border-[#999] rounded-sm mb-4">
          <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] border-b border-[#999] px-3 py-2">
            <h2 className="text-sm font-bold text-[#333]">工作清單列表</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#f0f0f0] border-b border-[#ccc]">
                  <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">
                    工作
                  </th>
                  <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">
                    工作類別
                  </th>
                  <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">
                    日期
                  </th>
                  <th className="px-3 py-2 text-left text-[#333] font-semibold">
                    狀態
                  </th>
                </tr>
              </thead>
              <tbody>
                {workItems.map((item, idx) => (
                  <tr
                    key={item.id}
                    className={`border-b border-[#e0e0e0] hover:bg-[#e8f0ff] cursor-pointer ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'
                    }`}
                    onClick={() => {
                      if (item.category === '排班作業') setLocation('/scheduling');
                    }}
                  >
                    <td className="px-3 py-2 text-[#333] border-r border-[#e0e0e0]">
                      <span className="text-[#0066cc] underline cursor-pointer">
                        {item.title}
                        {item.dateRange && `(${item.dateRange})`}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-[#333] border-r border-[#e0e0e0]">
                      {item.category}
                    </td>
                    <td className="px-3 py-2 text-[#333] border-r border-[#e0e0e0]">
                      {item.date}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${
                          item.status === '未完成'
                            ? 'bg-[#fff3cd] text-[#856404] border border-[#ffc107]'
                            : 'bg-[#d4edda] text-[#155724] border border-[#28a745]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 門市正規群件假日表 - 三個月日曆 */}
        <div className="bg-white border border-[#999] rounded-sm">
          <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d0d0d0] border-b border-[#999] px-3 py-2">
            <h2 className="text-sm font-bold text-[#333]">門市正規群件假日表</h2>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[prevMonth, currentMonth, nextMonth].map((monthDate, mi) => {
              const year = monthDate.getFullYear();
              const month = monthDate.getMonth();
              const weeks = generateCalendar(year, month);
              const isCurrentMonth = mi === 1;

              return (
                <div key={mi} className="border border-[#ccc] rounded-sm">
                  <div
                    className={`text-center py-1 text-xs font-bold border-b border-[#ccc] ${
                      isCurrentMonth
                        ? 'bg-[#4a6fa5] text-white'
                        : 'bg-[#e8e8e8] text-[#333]'
                    }`}
                  >
                    {year}年{month + 1}月
                  </div>
                  <table className="w-full text-[10px]">
                    <thead>
                      <tr className="bg-[#f0f0f0]">
                        {['一', '二', '三', '四', '五', '六', '日'].map(
                          (d) => (
                            <th
                              key={d}
                              className={`py-1 text-center ${
                                d === '六' || d === '日'
                                  ? 'text-[#cc0000]'
                                  : 'text-[#333]'
                              }`}
                            >
                              {d}
                            </th>
                          )
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {weeks.map((week, wi) => (
                        <tr key={wi}>
                          {week.map((day, di) => {
                            const isToday =
                              day === today.getDate() &&
                              month === today.getMonth() &&
                              year === today.getFullYear();
                            const isWeekend = di >= 5;

                            return (
                              <td
                                key={di}
                                className={`py-1 text-center ${
                                  isToday
                                    ? 'bg-[#4a6fa5] text-white font-bold rounded-sm'
                                    : isWeekend
                                    ? 'text-[#cc0000]'
                                    : 'text-[#333]'
                                }`}
                              >
                                {day || ''}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </SystemLayout>
  );
}
