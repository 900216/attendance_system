/**
 * 登入頁面 - 鮮豔科技風格
 * 深色背景 + 霓虹發光 + 科技感動畫
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';

export default function Login() {
  const [, setLocation] = useLocation();
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId.trim()) { toast.error('請輸入帳號'); return; }
    if (!password.trim()) { toast.error('請輸入密碼'); return; }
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
    } catch {
      toast.error('登入失敗，請重試');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckIn = () => {
    if (!employeeId.trim()) { toast.error('請輸入帳號'); return; }
    const now = new Date().toTimeString().split(' ')[0];
    const records = JSON.parse(localStorage.getItem('attendance') || '[]');
    const today = new Date().toISOString().split('T')[0];
    const existing = records.find(
      (r: any) => r.employeeId === employeeId.padStart(8, '0') && r.date === today
    );
    if (existing) { toast.error('今日已簽到'); return; }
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
    if (!employeeId.trim()) { toast.error('請輸入帳號'); return; }
    const now = new Date().toTimeString().split(' ')[0];
    const records = JSON.parse(localStorage.getItem('attendance') || '[]');
    const today = new Date().toISOString().split('T')[0];
    const idx = records.findIndex(
      (r: any) =>
        r.employeeId === employeeId.padStart(8, '0') &&
        r.date === today &&
        !r.checkOutTime
    );
    if (idx === -1) { toast.error('請先簽到或今日已簽退'); return; }
    records[idx].checkOutTime = now;
    localStorage.setItem('attendance', JSON.stringify(records));
    toast.success(`簽退成功：${now}`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* 動態背景粒子效果 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute w-[600px] h-[600px] rounded-full opacity-20"
          style={{
            background: 'radial-gradient(circle, oklch(0.5 0.2 240 / 40%) 0%, transparent 70%)',
            top: '-200px', left: '-200px',
            animation: 'float1 8s ease-in-out infinite',
          }}
        />
        <div className="absolute w-[500px] h-[500px] rounded-full opacity-15"
          style={{
            background: 'radial-gradient(circle, oklch(0.6 0.18 195 / 40%) 0%, transparent 70%)',
            bottom: '-150px', right: '-150px',
            animation: 'float2 10s ease-in-out infinite',
          }}
        />
        <div className="absolute w-[300px] h-[300px] rounded-full opacity-10"
          style={{
            background: 'radial-gradient(circle, oklch(0.5 0.25 290 / 40%) 0%, transparent 70%)',
            top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
            animation: 'float3 12s ease-in-out infinite',
          }}
        />
        {/* 網格線背景 */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `
              linear-gradient(oklch(0.7 0.2 240 / 50%) 1px, transparent 1px),
              linear-gradient(90deg, oklch(0.7 0.2 240 / 50%) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />
      </div>

      <style>{`
        @keyframes float1 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(30px, 20px); } }
        @keyframes float2 { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-20px, -30px); } }
        @keyframes float3 { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(1.2); } }
        @keyframes borderGlow {
          0%, 100% { border-color: oklch(0.5 0.15 240 / 50%); }
          50% { border-color: oklch(0.7 0.2 240 / 80%); }
        }
      `}</style>

      <div className="w-full max-w-lg relative z-10">
        {/* 系統標題區域 */}
        <div className="tech-card rounded-t-lg p-8 text-center relative overflow-hidden"
          style={{ animation: 'borderGlow 3s ease-in-out infinite' }}>
          {/* 頂部霓虹線 */}
          <div className="absolute top-0 left-0 right-0 h-[2px]"
            style={{ background: 'linear-gradient(90deg, transparent, oklch(0.7 0.2 240), oklch(0.8 0.18 195), oklch(0.75 0.2 155), transparent)' }}
          />
          <div className="relative z-10">
            <div className="flex items-center justify-center gap-4 mb-3">
              <div className="w-14 h-14 rounded-lg flex items-center justify-center neon-glow-blue"
                style={{ background: 'linear-gradient(135deg, oklch(0.4 0.18 240), oklch(0.3 0.15 260))' }}>
                <span className="text-white text-xl font-bold" style={{ textShadow: '0 0 10px oklch(0.8 0.18 195 / 80%)' }}>考</span>
              </div>
              <div>
                <h1 className="text-3xl font-bold neon-text-blue tracking-wider">考勤管理系統</h1>
                <p className="text-sm neon-text-cyan tracking-[0.3em]">ROSTERING SYSTEM</p>
              </div>
            </div>
            <div className="mt-3 text-xs" style={{ color: 'oklch(0.6 0.08 240)' }}>
              {currentTime.toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long' })}
              {' '}
              {currentTime.toLocaleTimeString('zh-TW', { hour12: false })}
            </div>
          </div>
        </div>

        {/* 公告區域 */}
        <div className="tech-card border-t-0 rounded-none px-6 py-4 space-y-3">
          <div className="rounded-md p-3 relative overflow-hidden"
            style={{ background: 'oklch(0.18 0.04 55 / 50%)', border: '1px solid oklch(0.6 0.15 55 / 40%)' }}>
            <div className="absolute top-0 left-0 w-1 h-full" style={{ background: 'oklch(0.75 0.2 55)' }} />
            <p className="text-xs font-bold ml-2" style={{ color: 'oklch(0.85 0.15 55)' }}>
              ⚡ 緊急公告
            </p>
            <p className="text-[11px] ml-2 mt-1" style={{ color: 'oklch(0.7 0.05 55)' }}>
              考勤系統離線版運行中。所有數據存儲在本地瀏覽器中，請定期備份。
            </p>
          </div>
          <div className="rounded-md p-3 relative overflow-hidden"
            style={{ background: 'oklch(0.18 0.03 240 / 50%)', border: '1px solid oklch(0.4 0.08 240 / 40%)' }}>
            <div className="absolute top-0 left-0 w-1 h-full" style={{ background: 'oklch(0.7 0.2 240)' }} />
            <p className="text-xs font-bold ml-2" style={{ color: 'oklch(0.8 0.1 240)' }}>
              📋 一般公告
            </p>
            <p className="text-[11px] ml-2 mt-1" style={{ color: 'oklch(0.65 0.04 240)' }}>
              考勤系統單機版 [{new Date().toLocaleDateString('zh-TW')}]
            </p>
          </div>
        </div>

        {/* 登入表單 */}
        <div className="tech-card border-t-0 rounded-none px-6 pb-6 pt-2">
          <div className="rounded-md p-5"
            style={{ background: 'oklch(0.13 0.025 260 / 80%)', border: '1px solid oklch(0.35 0.06 240 / 40%)' }}>
            <p className="text-sm font-bold mb-4 neon-text-cyan">請輸入帳號密碼</p>
            <form onSubmit={handleLogin}>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium w-16 text-right" style={{ color: 'oklch(0.7 0.08 240)' }}>
                    帳　號
                  </label>
                  <input
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="員工編號"
                    className="flex-1 px-3 py-2 text-sm rounded-md tech-input"
                    disabled={isLoading}
                  />
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium w-16 text-right" style={{ color: 'oklch(0.7 0.08 240)' }}>
                    密　碼
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="密碼"
                    className="flex-1 px-3 py-2 text-sm rounded-md tech-input"
                    disabled={isLoading}
                  />
                </div>
                <p className="text-[10px] ml-[76px]" style={{ color: 'oklch(0.55 0.05 240)' }}>
                  *注意：簽到/簽退僅需輸入帳號，不用輸入密碼
                </p>
                <p className="text-[10px] ml-[76px] cursor-pointer hover:underline" style={{ color: 'oklch(0.7 0.18 195)' }}>
                  *忘記密碼？
                </p>
                <p className="text-[10px] ml-[76px]" style={{ color: 'oklch(0.7 0.2 25)' }}>
                  否退國際本人，請勿代替簽到。
                </p>
              </div>

              {/* 按鈕區域 */}
              <div className="flex items-center gap-3 mt-5 ml-[76px]">
                <button
                  type="button"
                  onClick={handleCheckIn}
                  className="px-5 py-2 text-xs rounded-md tech-btn font-medium transition-all"
                >
                  ⏱ 簽到
                </button>
                <button
                  type="button"
                  onClick={handleCheckOut}
                  className="px-5 py-2 text-xs rounded-md tech-btn font-medium transition-all"
                >
                  ⏱ 簽退
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-6 py-2 text-xs rounded-md tech-btn-primary font-bold transition-all disabled:opacity-50"
                >
                  {isLoading ? '⟳ 登入中...' : '▶ 登入'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* 演示提示 */}
        <div className="tech-card border-t-0 rounded-b-lg px-6 py-4">
          <div className="rounded-md p-3"
            style={{ background: 'oklch(0.18 0.04 195 / 40%)', border: '1px solid oklch(0.6 0.15 195 / 30%)' }}>
            <p className="text-[11px]" style={{ color: 'oklch(0.8 0.12 195)' }}>
              <strong>💡 演示模式：</strong>輸入任意帳號和密碼即可登入。帳號將自動補齊為8位數字。
            </p>
          </div>
        </div>

        {/* 底部裝飾線 */}
        <div className="mt-6 h-[1px] mx-8"
          style={{ background: 'linear-gradient(90deg, transparent, oklch(0.5 0.15 240 / 50%), oklch(0.6 0.18 195 / 50%), transparent)' }}
        />
        <div className="text-center mt-3">
          <p className="text-[10px]" style={{ color: 'oklch(0.45 0.05 240)' }}>
            Copyright © 2024 考勤管理系統 單機離線版 | Powered by Tech
          </p>
        </div>
      </div>
    </div>
  );
}
