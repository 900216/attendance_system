/**
 * 系統設置頁面 - 仿原始考勤管理系統風格
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import SystemLayout from '@/components/SystemLayout';
import { toast } from 'sonner';

export default function Settings() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);
  }, [setLocation]);

  const handleExportData = () => {
    const data = {
      exportDate: new Date().toISOString(),
      employees: JSON.parse(localStorage.getItem('employees') || '[]'),
      schedules: JSON.parse(localStorage.getItem('schedules') || '[]'),
      attendance: JSON.parse(localStorage.getItem('attendance') || '[]'),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `考勤系統備份_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    toast.success('數據已導出');
  };

  const handleImportData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event: any) => {
        try {
          const data = JSON.parse(event.target.result);
          if (data.employees) localStorage.setItem('employees', JSON.stringify(data.employees));
          if (data.schedules) localStorage.setItem('schedules', JSON.stringify(data.schedules));
          if (data.attendance) localStorage.setItem('attendance', JSON.stringify(data.attendance));
          toast.success('數據已導入');
          window.location.reload();
        } catch {
          toast.error('導入失敗，請檢查文件格式');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleClearData = () => {
    if (confirm('確定要清除所有數據嗎？此操作無法撤銷。')) {
      localStorage.removeItem('employees');
      localStorage.removeItem('schedules');
      localStorage.removeItem('attendance');
      toast.success('所有數據已清除');
      window.location.reload();
    }
  };

  if (!user) return null;

  const empCount = JSON.parse(localStorage.getItem('employees') || '[]').length;
  const schedCount = JSON.parse(localStorage.getItem('schedules') || '[]').length;
  const attCount = JSON.parse(localStorage.getItem('attendance') || '[]').length;

  return (
    <SystemLayout activeMenu="system" activeSubMenu="/settings">
      <div className="max-w-4xl mx-auto">
        {/* 標題區 */}
        <div className="bg-[#4a6fa5] text-white px-4 py-2 rounded-t-sm">
          <span className="text-sm font-bold">系統設置</span>
        </div>

        {/* 個人資料 */}
        <div className="bg-white border border-[#999] border-t-0 p-4">
          <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
            <h3 className="text-xs font-bold text-[#333]">個人資料</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] text-[#666] mb-1">員工編號</label>
              <input
                type="text"
                value={user.id}
                disabled
                className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-[#e8e8e8] text-[#333]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#666] mb-1">姓名</label>
              <input
                type="text"
                value={user.name}
                disabled
                className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-[#e8e8e8] text-[#333]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#666] mb-1">職位</label>
              <input
                type="text"
                value={user.position || '-'}
                disabled
                className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-[#e8e8e8] text-[#333]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#666] mb-1">部門</label>
              <input
                type="text"
                value={user.department || '-'}
                disabled
                className="w-full text-xs border border-[#999] rounded-sm px-2 py-1 bg-[#e8e8e8] text-[#333]"
              />
            </div>
          </div>
        </div>

        {/* 數據管理 */}
        <div className="bg-white border border-[#999] border-t-0 p-4">
          <div className="bg-gradient-to-b from-[#e8e8e8] to-[#d8d8d8] px-3 py-2 mb-3 border border-[#ccc]">
            <h3 className="text-xs font-bold text-[#333]">數據管理</h3>
          </div>

          <div className="bg-[#e8f4fd] border border-[#b8daff] rounded-sm p-3 mb-3 text-[11px] text-[#004085]">
            本系統所有數據存儲在您的設備本地（LocalStorage），不會上傳到任何服務器。建議定期備份重要數據。
          </div>

          {/* 數據統計 */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="border border-[#ccc] rounded-sm p-3 bg-[#f8f8f8] text-center">
              <p className="text-[10px] text-[#666]">員工資料</p>
              <p className="text-lg font-bold text-[#333]">{empCount}</p>
              <p className="text-[10px] text-[#999]">筆</p>
            </div>
            <div className="border border-[#ccc] rounded-sm p-3 bg-[#f8f8f8] text-center">
              <p className="text-[10px] text-[#666]">排班記錄</p>
              <p className="text-lg font-bold text-[#333]">{schedCount}</p>
              <p className="text-[10px] text-[#999]">筆</p>
            </div>
            <div className="border border-[#ccc] rounded-sm p-3 bg-[#f8f8f8] text-center">
              <p className="text-[10px] text-[#666]">出勤記錄</p>
              <p className="text-lg font-bold text-[#333]">{attCount}</p>
              <p className="text-[10px] text-[#999]">筆</p>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <button
              onClick={handleExportData}
              className="px-4 py-1.5 text-xs bg-[#4a6fa5] text-white border border-[#3a5f95] rounded-sm hover:bg-[#3a5f95] font-medium"
            >
              導出全部數據
            </button>
            <button
              onClick={handleImportData}
              className="px-4 py-1.5 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] text-[#333] font-medium"
            >
              導入數據
            </button>
          </div>
        </div>

        {/* 危險操作 */}
        <div className="bg-[#fff5f5] border border-[#999] border-t-0 p-4">
          <div className="bg-gradient-to-b from-[#f8d7da] to-[#f5c6cb] px-3 py-2 mb-3 border border-[#dc3545]">
            <h3 className="text-xs font-bold text-[#721c24]">⚠️ 危險操作</h3>
          </div>
          <p className="text-[11px] text-[#721c24] mb-3">
            此操作將永久刪除所有員工、排班和出勤記錄。此操作無法撤銷，請確保已備份。
          </p>
          <button
            onClick={handleClearData}
            className="px-4 py-1.5 text-xs bg-[#dc3545] text-white border border-[#c82333] rounded-sm hover:bg-[#c82333] font-medium"
          >
            清除所有數據
          </button>
        </div>

        {/* 系統信息 */}
        <div className="bg-[#f8f8f8] border border-[#999] border-t-0 px-3 py-2 text-[10px] text-[#666]">
          <p><strong>系統名稱：</strong>考勤管理系統 (Rostering System)</p>
          <p><strong>版本：</strong>1.0.0 單機離線版</p>
          <p><strong>數據存儲：</strong>本地 LocalStorage</p>
        </div>
      </div>
    </SystemLayout>
  );
}
