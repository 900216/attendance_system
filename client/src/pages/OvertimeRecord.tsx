/**
 * 加班紀錄頁面
 * 記錄員工加班時數，支援直接轉為代休
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';

interface OvertimeRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  overtimeHours: number;
  reason: string;
  status: 'pending' | 'approved' | 'converted_to_comp';
  convertedToCompDay?: string;
  notes?: string;
  createdAt: string;
}

interface Employee {
  id: string;
  code: string;
  name: string;
  type: '正職' | '時薪制';
  department?: string;
}

export default function OvertimeRecord() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [records, setRecords] = useState<OvertimeRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<OvertimeRecord | null>(null);
  const [showConvertModal, setShowConvertModal] = useState(false);

  // 表單狀態
  const [formData, setFormData] = useState({
    employeeId: '',
    date: new Date().toISOString().split('T')[0],
    overtimeHours: 0,
    reason: '',
    notes: '',
  });

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) { setLocation('/login'); return; }
    setUser(currentUser);
    
    // 載入加班紀錄
    const saved = localStorage.getItem('overtime_records');
    if (saved) setRecords(JSON.parse(saved));
    
    // 載入員工資料
    const empData = localStorage.getItem('employees');
    if (empData) setEmployees(JSON.parse(empData));
  }, [setLocation]);

  const handleAddRecord = () => {
    if (!formData.employeeId || formData.overtimeHours <= 0) {
      toast.error('請選擇員工並輸入加班時數');
      return;
    }

    const employee = employees.find(e => e.id === formData.employeeId);
    if (!employee) {
      toast.error('員工資料不存在');
      return;
    }

    const newRecord: OvertimeRecord = {
      id: `ot${Date.now()}`,
      employeeId: formData.employeeId,
      employeeName: employee.name,
      date: formData.date,
      overtimeHours: formData.overtimeHours,
      reason: formData.reason,
      status: 'pending',
      notes: formData.notes,
      createdAt: new Date().toISOString(),
    };

    const updated = [...records, newRecord];
    setRecords(updated);
    localStorage.setItem('overtime_records', JSON.stringify(updated));
    
    // 重置表單
    setFormData({
      employeeId: '',
      date: new Date().toISOString().split('T')[0],
      overtimeHours: 0,
      reason: '',
      notes: '',
    });
    setShowAddForm(false);
    toast.success('加班紀錄已新增');
  };

  const handleApprove = (record: OvertimeRecord) => {
    const updated = records.map(r => 
      r.id === record.id ? { ...r, status: 'approved' as const } : r
    );
    setRecords(updated);
    localStorage.setItem('overtime_records', JSON.stringify(updated));
    toast.success('加班紀錄已核准');
  };

  const handleConvertToCompDay = (record: OvertimeRecord) => {
    setSelectedRecord(record);
    setShowConvertModal(true);
  };

  const confirmConvertToCompDay = () => {
    if (!selectedRecord) return;

    // 計算代休天數（8小時 = 1天代休）
    const compDays = Math.floor(selectedRecord.overtimeHours / 8);
    const remainingHours = selectedRecord.overtimeHours % 8;

    if (compDays === 0 && remainingHours > 0) {
      toast.error(`加班時數未滿8小時（${remainingHours}小時），無法轉為代休`);
      return;
    }

    // 更新加班紀錄
    const updated = records.map(r =>
      r.id === selectedRecord.id
        ? {
            ...r,
            status: 'converted_to_comp' as const,
            convertedToCompDay: new Date().toISOString().split('T')[0],
          }
        : r
    );
    setRecords(updated);
    localStorage.setItem('overtime_records', JSON.stringify(updated));

    // 更新代休累積
    const compDayData = localStorage.getItem('compDays') || '{}';
    const compDaysMap = JSON.parse(compDayData);
    const key = `${selectedRecord.employeeId}_${new Date().getFullYear()}`;
    compDaysMap[key] = (compDaysMap[key] || 0) + compDays;
    localStorage.setItem('compDays', JSON.stringify(compDaysMap));

    setShowConvertModal(false);
    setSelectedRecord(null);
    toast.success(`已轉為${compDays}天代休${remainingHours > 0 ? `（剩餘${remainingHours}小時）` : ''}`);
  };

  const handleDeleteRecord = (id: string) => {
    if (!confirm('確定要刪除此加班紀錄？')) return;
    const updated = records.filter(r => r.id !== id);
    setRecords(updated);
    localStorage.setItem('overtime_records', JSON.stringify(updated));
    toast.success('加班紀錄已刪除');
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending': return '待核准';
      case 'approved': return '已核准';
      case 'converted_to_comp': return '已轉代休';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'text-[#ff9800]';
      case 'approved': return 'text-[#4caf50]';
      case 'converted_to_comp': return 'text-[#2196f3]';
      default: return 'text-[#666]';
    }
  };

  if (!user) return null;

  return (
    <SystemLayout activeMenu="attendance" activeSubMenu="/overtime-record">
      <div className="max-w-6xl mx-auto">
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm flex items-center justify-between">
          <span className="text-sm font-bold">加班紀錄</span>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-3 py-1 text-xs bg-[#28a745] text-white rounded-sm hover:bg-[#218838] font-bold"
          >
            {showAddForm ? '取消' : '+ 新增加班紀錄'}
          </button>
        </div>

        <div className="bg-white border border-[#999] border-t-0 p-4">
          {/* 新增表單 */}
          {showAddForm && (
            <div className="bg-[#f0f8ff] border border-[#99ccff] rounded-sm p-4 mb-4">
              <h3 className="text-xs font-bold text-[#333] mb-3">新增加班紀錄</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-bold text-[#333] mb-2">員工 *</label>
                  <select
                    value={formData.employeeId}
                    onChange={e => setFormData({ ...formData, employeeId: e.target.value })}
                    className="w-full text-xs border border-[#999] rounded-sm px-3 py-2 text-[#333]"
                  >
                    <option value="">-- 請選擇 --</option>
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#333] mb-2">加班日期 *</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className="w-full text-xs border border-[#999] rounded-sm px-3 py-2 text-[#333]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#333] mb-2">加班時數 *</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={formData.overtimeHours}
                    onChange={e => setFormData({ ...formData, overtimeHours: Number(e.target.value) })}
                    className="w-full text-xs border border-[#999] rounded-sm px-3 py-2 text-[#333]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#333] mb-2">加班原因</label>
                  <input
                    type="text"
                    value={formData.reason}
                    onChange={e => setFormData({ ...formData, reason: e.target.value })}
                    placeholder="如：門市客流量大"
                    className="w-full text-xs border border-[#999] rounded-sm px-3 py-2 text-[#333]"
                  />
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-xs font-bold text-[#333] mb-2">備註</label>
                <textarea
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="其他說明"
                  rows={2}
                  className="w-full text-xs border border-[#999] rounded-sm px-3 py-2 text-[#333]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddRecord}
                  className="px-4 py-2 text-xs bg-[#4a6fa5] text-white rounded-sm hover:bg-[#3a5f95] font-bold"
                >
                  確定
                </button>
                <button
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]"
                >
                  取消
                </button>
              </div>
            </div>
          )}

          {/* 加班紀錄表 */}
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#f0f0f0] border-b border-[#ccc]">
                <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd] w-12">#</th>
                <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">員工</th>
                <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">加班日期</th>
                <th className="px-3 py-2 text-center text-[#333] font-semibold border-r border-[#ddd]">時數</th>
                <th className="px-3 py-2 text-left text-[#333] font-semibold border-r border-[#ddd]">原因</th>
                <th className="px-3 py-2 text-center text-[#333] font-semibold border-r border-[#ddd]">狀態</th>
                <th className="px-3 py-2 text-center text-[#333] font-semibold">操作</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, idx) => (
                <tr key={record.id} className={`border-b border-[#e0e0e0] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f8f8]'}`}>
                  <td className="px-3 py-2 text-[#666] border-r border-[#e0e0e0]">{idx + 1}</td>
                  <td className="px-3 py-2 text-[#333] font-medium border-r border-[#e0e0e0]">{record.employeeName}</td>
                  <td className="px-3 py-2 text-[#333] border-r border-[#e0e0e0]">{record.date}</td>
                  <td className="px-3 py-2 text-center font-bold text-[#4a6fa5] border-r border-[#e0e0e0]">{record.overtimeHours}h</td>
                  <td className="px-3 py-2 text-[#333] border-r border-[#e0e0e0]">{record.reason || '-'}</td>
                  <td className={`px-3 py-2 text-center font-bold border-r border-[#e0e0e0] ${getStatusColor(record.status)}`}>
                    {getStatusLabel(record.status)}
                  </td>
                  <td className="px-3 py-2 text-center space-x-1">
                    {record.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprove(record)}
                          className="px-2 py-1 text-[10px] bg-[#4caf50] text-white rounded-sm hover:bg-[#45a049]"
                        >
                          核准
                        </button>
                        <button
                          onClick={() => handleConvertToCompDay(record)}
                          className="px-2 py-1 text-[10px] bg-[#2196f3] text-white rounded-sm hover:bg-[#0b7dda]"
                        >
                          轉代休
                        </button>
                      </>
                    )}
                    {record.status === 'approved' && (
                      <button
                        onClick={() => handleConvertToCompDay(record)}
                        className="px-2 py-1 text-[10px] bg-[#2196f3] text-white rounded-sm hover:bg-[#0b7dda]"
                      >
                        轉代休
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteRecord(record.id)}
                      className="px-2 py-1 text-[10px] bg-[#f44336] text-white rounded-sm hover:bg-[#da190b]"
                    >
                      刪除
                    </button>
                  </td>
                </tr>
              ))}
              {records.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-4 text-center text-[#999]">
                    尚無加班紀錄
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 轉代休確認彈窗 */}
      {showConvertModal && selectedRecord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-sm p-6 max-w-md w-full mx-4">
            <h3 className="text-sm font-bold text-[#333] mb-4">轉為代休確認</h3>
            <div className="bg-[#e8f4fd] border border-[#b8daff] rounded-sm p-3 mb-4 text-xs text-[#004085]">
              <p className="mb-2">
                <strong>員工：</strong> {selectedRecord.employeeName}
              </p>
              <p className="mb-2">
                <strong>加班時數：</strong> {selectedRecord.overtimeHours} 小時
              </p>
              <p>
                <strong>代休天數：</strong> {Math.floor(selectedRecord.overtimeHours / 8)} 天
                {selectedRecord.overtimeHours % 8 > 0 && ` + ${selectedRecord.overtimeHours % 8} 小時`}
              </p>
            </div>
            <p className="text-xs text-[#666] mb-4">
              確定要將此加班紀錄轉為代休嗎？系統將自動累積代休天數。
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setShowConvertModal(false);
                  setSelectedRecord(null);
                }}
                className="px-4 py-2 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333]"
              >
                取消
              </button>
              <button
                onClick={confirmConvertToCompDay}
                className="px-4 py-2 text-xs bg-[#2196f3] text-white rounded-sm hover:bg-[#0b7dda] font-bold"
              >
                確認轉為代休
              </button>
            </div>
          </div>
        </div>
      )}
    </SystemLayout>
  );
}
