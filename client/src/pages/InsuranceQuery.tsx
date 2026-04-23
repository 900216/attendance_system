/**
 * 加退保作業後查詢頁面 - 仿原始考勤管理系統風格
 * 根據IMG_1597圖片設計
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';

interface InsuranceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  type: '加保' | '退保';
  date: string;
  status: '未完成' | '已完成';
  zone: string;
  store: string;
}

export default function InsuranceQuery() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [records, setRecords] = useState<InsuranceRecord[]>([]);
  const [zone, setZone] = useState('全部');
  const [store, setStore] = useState('全部');
  const [startDate, setStartDate] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split('T')[0]
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [statusFilter, setStatusFilter] = useState('全部');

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
    const data = localStorage.getItem('insurance_records');
    if (data) {
      setRecords(JSON.parse(data));
    }
  };

  const handleAddSample = () => {
    const sampleRecords: InsuranceRecord[] = [
      {
        id: Date.now().toString(),
        employeeId: '111111',
        employeeName: '王小明',
        type: '加保',
        date: new Date().toISOString().split('T')[0],
        status: '未完成',
        zone: '北區',
        store: '台北旗艦店',
      },
      {
        id: (Date.now() + 1).toString(),
        employeeId: '222222',
        employeeName: '李小華',
        type: '退保',
        date: new Date().toISOString().split('T')[0],
        status: '已完成',
        zone: '北區',
        store: '新北門市',
      },
      {
        id: (Date.now() + 2).toString(),
        employeeId: '333333',
        employeeName: '張大偉',
        type: '加保',
        date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
        status: '已完成',
        zone: '中區',
        store: '台中門市',
      },
    ];
    localStorage.setItem('insurance_records', JSON.stringify(sampleRecords));
    setRecords(sampleRecords);
    toast.success('已載入範例數據');
  };

  const filteredRecords = records.filter((r) => {
    const dateMatch = r.date >= startDate && r.date <= endDate;
    const zoneMatch = zone === '全部' || r.zone === zone;
    const storeMatch = store === '全部' || r.store === store;
    const statusMatch = statusFilter === '全部' || r.status === statusFilter;
    return dateMatch && zoneMatch && storeMatch && statusMatch;
  });

  if (!user) return null;

  return (
    <SystemLayout activeMenu="attendance" activeSubMenu="/insurance-query">
      <div className="max-w-6xl mx-auto">
        {/* 標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm">
          <span className="text-sm font-bold">加、退保作業後查詢</span>
        </div>

        {/* 查詢條件區域 */}
        <div className="bg-white border border-[#999] border-t-0 p-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
            <div>
              <label className="block text-[10px] text-[#666] mb-1">ZONE：</label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              >
                <option>全部</option>
                <option>北區</option>
                <option>中區</option>
                <option>南區</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-[#666] mb-1">門市：</label>
              <select
                value={store}
                onChange={(e) => setStore(e.target.value)}
                className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              >
                <option>全部</option>
                <option>台北旗艦店</option>
                <option>新北門市</option>
                <option>台中門市</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-[#666] mb-1">到/退職日期起：</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#666] mb-1">到/退職日期迄：</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-[10px] text-[#666]">狀態：</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs border border-[#999] rounded-sm px-2 py-1 bg-white text-[#333]"
              >
                <option>全部</option>
                <option>未完成</option>
                <option>已完成</option>
              </select>
            </div>
            <button
              onClick={loadRecords}
              className="px-3 py-1 text-xs bg-[#4a6fa5] text-white border border-[#3a5f95] rounded-sm hover:bg-[#3a5f95] font-medium"
            >
              查詢
            </button>
            <button
              onClick={handleAddSample}
              className="px-3 py-1 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333] font-medium"
            >
              載入範例
            </button>
          </div>
        </div>

        {/* 工作清單列表 */}
        <div className="bg-[#f0f0f0] border border-[#999] border-t-0 px-3 py-2">
          <span className="text-xs text-[#333] font-bold">工作清單列表</span>
        </div>

        <div className="bg-white border border-[#999] border-t-0 overflow-x-auto">
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-[#e8e8e8]">
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  工作
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  工作類別
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  日期
                </th>
                <th className="border border-[#ccc] px-3 py-2 text-[#333] font-semibold text-left">
                  狀態
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={4} className="border border-[#ccc] px-4 py-8 text-center text-[#999]">
                    查無記錄。可點擊「載入範例」查看示範數據。
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record, idx) => (
                  <tr
                    key={record.id}
                    className={`hover:bg-[#e8f0ff] cursor-pointer ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'
                    }`}
                  >
                    <td className="border border-[#ccc] px-3 py-2 text-[#0066cc] underline">
                      {record.type}作業 - {record.employeeName} ({record.employeeId})
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                      {record.type}作業
                    </td>
                    <td className="border border-[#ccc] px-3 py-2 text-[#333]">
                      {record.date}
                    </td>
                    <td className="border border-[#ccc] px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${
                          record.status === '已完成'
                            ? 'bg-[#d4edda] text-[#155724] border border-[#28a745]'
                            : 'bg-[#fff3cd] text-[#856404] border border-[#ffc107]'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 詳細資料區域 */}
        {filteredRecords.length > 0 && (
          <div className="bg-white border border-[#999] border-t-0 p-3">
            <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
              <h3 className="text-xs font-bold text-[#333]">詳細資料</h3>
            </div>
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="bg-[#f0f0f0]">
                  <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">
                    員工編號
                  </th>
                  <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">
                    姓名
                  </th>
                  <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">
                    類型
                  </th>
                  <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">
                    ZONE
                  </th>
                  <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">
                    門市
                  </th>
                  <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">
                    日期
                  </th>
                  <th className="border border-[#ccc] px-3 py-1.5 text-[#333] font-semibold text-left">
                    狀態
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record, idx) => (
                  <tr
                    key={record.id}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}
                  >
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333] font-mono">
                      {record.employeeId}
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">
                      {record.employeeName}
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">
                      {record.type}
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">
                      {record.zone}
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">
                      {record.store}
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5 text-[#333]">
                      {record.date}
                    </td>
                    <td className="border border-[#ccc] px-3 py-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-sm text-[10px] font-medium ${
                          record.status === '已完成'
                            ? 'bg-[#d4edda] text-[#155724] border border-[#28a745]'
                            : 'bg-[#fff3cd] text-[#856404] border border-[#ffc107]'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 底部信息 */}
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]">
          <p>查詢結果：共 {filteredRecords.length} 筆記錄</p>
        </div>
      </div>
    </SystemLayout>
  );
}
