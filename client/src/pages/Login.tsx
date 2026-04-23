/**
 * 登入頁面 - 仿原始考勤管理系統風格
 */

import { useState } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';

export default function Login() {
  const [, setLocation] = useLocation();
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!employeeId.trim()) {
      toast.error('請輸入帳號');
      return;
    }

    if (!password.trim()) {
      toast.error('請輸入密碼');
      return;
    }

    setIsLoading(true);

    try {
      const user = {
        id: employeeId.padStart(8, '0'),
        name: `員工 ${employeeId}`,
        position: 'Staff',
        department: '總部',
        loginTime: new Date().toISOString(),
      };

      localStorage_util.setUser(user);
      toast.success('登入成功');
      setLocation('/dashboard');
    } catch (error) {
      toast.error('登入失敗，請重試');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckIn = () => {
    if (!employeeId.trim()) {
      toast.error('請輸入帳號');
      return;
    }
    const now = new Date().toTimeString().split(' ')[0];
    const records = JSON.parse(localStorage.getItem('attendance') || '[]');
    const today = new Date().toISOString().split('T')[0];
    const existing = records.find(
      (r: any) => r.employeeId === employeeId.padStart(8, '0') && r.date === today
    );
    if (existing) {
      toast.error('今日已簽到');
      return;
    }
    records.push({
      id: Date.now().toString(),
      employeeId: employeeId.padStart(8, '0'),
      date: today,
      checkInTime: now,
      status: 'present',
    });
    localStorage.setItem('attendance', JSON.stringify(records));
    toast.success(`簽到成功：${now}`);
  };

  const handleCheckOut = () => {
    if (!employeeId.trim()) {
      toast.error('請輸入帳號');
      return;
    }
    const now = new Date().toTimeString().split(' ')[0];
    const records = JSON.parse(localStorage.getItem('attendance') || '[]');
    const today = new Date().toISOString().split('T')[0];
    const idx = records.findIndex(
      (r: any) =>
        r.employeeId === employeeId.padStart(8, '0') &&
        r.date === today &&
        !r.checkOutTime
    );
    if (idx === -1) {
      toast.error('請先簽到或今日已簽退');
      return;
    }
    records[idx].checkOutTime = now;
    localStorage.setItem('attendance', JSON.stringify(records));
    toast.success(`簽退成功：${now}`);
  };

  return (
    <div className="min-h-screen bg-[#e8e8e8] flex items-center justify-center">
      <div className="w-full max-w-lg">
        {/* 系統標題區域 */}
        <div className="bg-gradient-to-b from-[#d8d8d8] to-[#b8b8b8] border border-[#999] rounded-t-sm p-6 text-center relative overflow-hidden">
          {/* 裝飾花紋背景 */}
          <div className="absolute inset-0 opacity-5">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#333] rounded-full -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-[#333] rounded-full translate-y-1/2 -translate-x-1/2" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="w-10 h-10 bg-[#2d5a27] rounded flex items-center justify-center">
                <span className="text-white text-sm font-bold">考</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#333]">考勤管理系統</h1>
                <p className="text-sm text-[#666]">Rostering System</p>
              </div>
            </div>
          </div>
        </div>

        {/* 公告區域 */}
        <div className="bg-white border-x border-[#999] px-6 py-3">
          <div className="border border-[#ccc] rounded-sm p-3 bg-[#fffff0]">
            <p className="text-xs text-[#333] font-bold mb-1">緊急公告</p>
            <p className="text-[11px] text-[#666] leading-relaxed">
              考勤系統離線版運行中。所有數據存儲在本地瀏覽器中，請定期備份。
            </p>
          </div>
          <div className="border border-[#ccc] rounded-sm p-3 bg-[#f8f8f8] mt-2">
            <p className="text-xs text-[#333] font-bold mb-1">一般公告</p>
            <p className="text-[11px] text-[#666] leading-relaxed">
              考勤系統單機版 [{new Date().toLocaleDateString('zh-TW')}]
            </p>
          </div>
        </div>

        {/* 登入表單 */}
        <div className="bg-white border-x border-b border-[#999] rounded-b-sm p-6">
          <div className="border border-[#ccc] rounded-sm p-4 bg-[#f8f8f8]">
            <p className="text-xs text-[#333] font-bold mb-3">請輸入帳號密碼</p>
            <form onSubmit={handleLogin}>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <label className="text-xs text-[#333] font-medium w-16 text-right">
                    帳　號
                  </label>
                  <input
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="員工編號"
                    className="flex-1 px-2 py-1.5 text-xs border border-[#999] rounded-sm bg-white text-[#333] focus:outline-none focus:border-[#4a6fa5]"
                    disabled={isLoading}
                  />
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-xs text-[#333] font-medium w-16 text-right">
                    密　碼
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="密碼"
                    className="flex-1 px-2 py-1.5 text-xs border border-[#999] rounded-sm bg-white text-[#333] focus:outline-none focus:border-[#4a6fa5]"
                    disabled={isLoading}
                  />
                </div>
                <p className="text-[10px] text-[#999] ml-[76px]">
                  *注意：簽到/簽退僅需輸入帳號，不用輸入密碼
                </p>
                <p className="text-[10px] text-[#0066cc] ml-[76px] cursor-pointer hover:underline">
                  *忘記密碼？
                </p>
                <p className="text-[10px] text-[#cc0000] ml-[76px]">
                  否退國際本人，請勿代替簽到。
                </p>
              </div>

              {/* 按鈕區域 */}
              <div className="flex items-center gap-2 mt-4 ml-[76px]">
                <button
                  type="button"
                  onClick={handleCheckIn}
                  className="px-4 py-1.5 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] active:bg-[#d0d0d0] text-[#333] font-medium"
                >
                  簽到
                </button>
                <button
                  type="button"
                  onClick={handleCheckOut}
                  className="px-4 py-1.5 text-xs bg-[#f0f0f0] border border-[#999] rounded-sm hover:bg-[#e0e0e0] active:bg-[#d0d0d0] text-[#333] font-medium"
                >
                  簽退
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-1.5 text-xs bg-[#4a6fa5] border border-[#3a5f95] rounded-sm hover:bg-[#3a5f95] text-white font-medium disabled:opacity-50"
                >
                  {isLoading ? '登入中...' : '登入'}
                </button>
              </div>
            </form>
          </div>

          {/* 演示提示 */}
          <div className="mt-3 p-3 bg-[#e8f4fd] border border-[#b8daff] rounded-sm">
            <p className="text-[10px] text-[#004085]">
              <strong>演示模式：</strong>輸入任意帳號和密碼即可登入。帳號將自動補齊為8位數字。
            </p>
          </div>
        </div>

        {/* 版權信息 */}
        <div className="text-center mt-4">
          <p className="text-[10px] text-[#999]">
            Copyright © 2024 考勤管理系統 單機離線版
          </p>
        </div>
      </div>
    </div>
  );
}
