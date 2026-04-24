/**
 * 系統佈局組件 - 鮮豔科技風格
 * 深色背景 + 霓虹發光導航 + 科技感邊框
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';

interface SubMenuItem {
  label: string;
  href: string;
}

interface MenuItem {
  label: string;
  key: string;
  subItems: SubMenuItem[];
}

const menuConfig: MenuItem[] = [
  {
    label: '出勤管理',
    key: 'attendance',
    subItems: [
      { label: '簽到/簽退', href: '/attendance' },
      { label: '出勤記錄查詢', href: '/attendance' },
      { label: '加班紀錄', href: '/overtime-record' },
      { label: '加退保作業後查詢', href: '/insurance-query' },
    ],
  },
  {
    label: '班表作業',
    key: 'scheduling',
    subItems: [
      { label: '安排班表', href: '/scheduling' },
      { label: '開啟本週費用排班表', href: '/scheduling?tab=cost' },
      { label: '列印本週班表', href: '/scheduling?tab=print' },
      { label: '休假管理', href: '/leave-management' },
    ],
  },
  {
    label: '員工資料',
    key: 'employees',
    subItems: [
      { label: '員工基本資料維護', href: '/employees' },
      { label: '加保作業', href: '/insurance-query?tab=add' },
      { label: '退保作業', href: '/insurance-query?tab=remove' },
      { label: '員工基本資料查詢', href: '/employees' },
    ],
  },
  {
    label: '系統管理',
    key: 'system',
    subItems: [
      { label: '加班紀錄', href: '/overtime-record' },
      { label: '薪資管理', href: '/salary' },
      { label: '費用報表', href: '/reports' },
      { label: '系統設置', href: '/settings' },
      { label: '數據管理', href: '/settings' },
    ],
  },
];

interface SystemLayoutProps {
  children: React.ReactNode;
  activeMenu?: string;
  activeSubMenu?: string;
}

export default function SystemLayout({
  children,
  activeMenu,
  activeSubMenu,
}: SystemLayoutProps) {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);

    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, [setLocation]);

  const handleLogout = () => {
    localStorage_util.clearUser();
    toast.success('已登出');
    setLocation('/login');
  };

  const formatDate = (date: Date) => {
    const days = ['日', '一', '二', '三', '四', '五', '六'];
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const day = days[date.getDay()];
    return `${y}/${m}/${d} 星期${day}`;
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('zh-TW', { hour12: false });
  };

  if (!user) {
    return null;
  }

  const activeMenuItem = menuConfig.find((m) => m.key === activeMenu);

  return (
    <div className="min-h-screen flex flex-col">
      {/* ===== 頂部系統標題欄 ===== */}
      <header className="relative" style={{ background: 'linear-gradient(180deg, oklch(0.16 0.04 260) 0%, oklch(0.12 0.03 260) 100%)' }}>
        {/* 頂部霓虹線 */}
        <div className="absolute top-0 left-0 right-0 h-[2px]"
          style={{ background: 'linear-gradient(90deg, oklch(0.75 0.2 155), oklch(0.7 0.2 240), oklch(0.8 0.18 195), oklch(0.6 0.25 290))' }}
        />

        {/* 第一行：系統名稱 + 日期時間 + 用戶信息 */}
        <div className="flex items-center justify-between px-4 py-2.5">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center neon-glow-blue"
                style={{ background: 'linear-gradient(135deg, oklch(0.4 0.18 240), oklch(0.3 0.15 260))' }}>
                <span className="text-white text-sm font-bold" style={{ textShadow: '0 0 8px oklch(0.8 0.18 195 / 80%)' }}>考</span>
              </div>
              <div>
                <h1 className="text-base font-bold neon-text-blue leading-tight tracking-wider">
                  考勤管理系統
                </h1>
                <p className="text-[10px] leading-tight tracking-[0.2em]" style={{ color: 'oklch(0.6 0.1 195)' }}>
                  Rostering System
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-xs font-mono" style={{ color: 'oklch(0.75 0.12 195)' }}>
                {formatDate(currentTime)} {formatTime(currentTime)}
              </p>
            </div>
            <div className="flex items-center gap-3 pl-4" style={{ borderLeft: '1px solid oklch(0.35 0.06 240 / 50%)' }}>
              <div className="text-right">
                <p className="text-xs" style={{ color: 'oklch(0.7 0.08 240)' }}>
                  門市：{user.department || '總部'}
                </p>
                <p className="text-xs" style={{ color: 'oklch(0.65 0.06 240)' }}>
                  {user.name} ({user.id})
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setLocation('/dashboard')}
                  className="px-3 py-1.5 text-[11px] rounded-md tech-btn font-medium"
                >
                  工作清單
                </button>
                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 text-[11px] rounded-md font-medium"
                  style={{
                    background: 'linear-gradient(135deg, oklch(0.3 0.08 25), oklch(0.25 0.06 15))',
                    border: '1px solid oklch(0.5 0.15 25 / 60%)',
                    color: 'oklch(0.85 0.1 25)',
                  }}
                >
                  登出
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 第二行：主導航選單 */}
        <div className="flex items-center px-4 py-0.5"
          style={{
            background: 'linear-gradient(180deg, oklch(0.14 0.035 260) 0%, oklch(0.11 0.025 260) 100%)',
            borderTop: '1px solid oklch(0.3 0.05 240 / 40%)',
            borderBottom: '1px solid oklch(0.3 0.05 240 / 40%)',
          }}>
          {menuConfig.map((menu) => (
            <div
              key={menu.key}
              className="relative"
              onMouseEnter={() => setHoveredMenu(menu.key)}
              onMouseLeave={() => setHoveredMenu(null)}
            >
              <button
                className="px-5 py-2.5 text-sm font-medium transition-all duration-200 relative"
                style={{
                  color: activeMenu === menu.key ? 'oklch(0.95 0.02 195)' : 'oklch(0.7 0.06 240)',
                  background: activeMenu === menu.key
                    ? 'linear-gradient(180deg, oklch(0.25 0.08 240) 0%, oklch(0.2 0.06 260) 100%)'
                    : 'transparent',
                  borderRight: '1px solid oklch(0.25 0.04 260 / 40%)',
                  textShadow: activeMenu === menu.key ? '0 0 10px oklch(0.8 0.18 195 / 60%)' : 'none',
                }}
              >
                {menu.label}
                {/* 活動指示器 */}
                {activeMenu === menu.key && (
                  <div className="absolute bottom-0 left-2 right-2 h-[2px]"
                    style={{ background: 'linear-gradient(90deg, oklch(0.7 0.2 240), oklch(0.8 0.18 195))' }}
                  />
                )}
              </button>

              {/* 下拉選單 */}
              {hoveredMenu === menu.key && (
                <div className="absolute top-full left-0 z-50 min-w-[200px] rounded-b-md overflow-hidden"
                  style={{
                    background: 'oklch(0.14 0.035 260 / 95%)',
                    border: '1px solid oklch(0.4 0.08 240 / 50%)',
                    borderTop: '2px solid oklch(0.7 0.2 240 / 70%)',
                    boxShadow: '0 8px 32px oklch(0 0 0 / 50%), 0 0 20px oklch(0.7 0.2 240 / 15%)',
                    backdropFilter: 'blur(12px)',
                  }}>
                  {menu.subItems.map((sub, idx) => (
                    <button
                      key={sub.href + idx}
                      onClick={() => {
                        setLocation(sub.href);
                        setHoveredMenu(null);
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm transition-all duration-150"
                      style={{
                        color: activeSubMenu === sub.href ? 'oklch(0.95 0.02 195)' : 'oklch(0.75 0.04 240)',
                        background: activeSubMenu === sub.href
                          ? 'linear-gradient(90deg, oklch(0.25 0.08 240 / 60%), transparent)'
                          : 'transparent',
                        borderBottom: idx < menu.subItems.length - 1 ? '1px solid oklch(0.25 0.03 260 / 40%)' : 'none',
                        borderLeft: activeSubMenu === sub.href ? '3px solid oklch(0.8 0.18 195)' : '3px solid transparent',
                      }}
                      onMouseEnter={(e) => {
                        if (activeSubMenu !== sub.href) {
                          e.currentTarget.style.background = 'linear-gradient(90deg, oklch(0.2 0.05 240 / 50%), transparent)';
                          e.currentTarget.style.color = 'oklch(0.9 0.06 195)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (activeSubMenu !== sub.href) {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = 'oklch(0.75 0.04 240)';
                        }
                      }}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </header>

      {/* ===== 子選單欄 ===== */}
      {activeMenuItem && (
        <div className="px-4 py-1.5 flex items-center gap-2"
          style={{
            background: 'oklch(0.13 0.03 260 / 80%)',
            borderBottom: '1px solid oklch(0.3 0.05 240 / 30%)',
          }}>
          <span className="text-xs mr-2" style={{ color: 'oklch(0.55 0.06 240)' }}>
            {activeMenuItem.label} &gt;
          </span>
          {activeMenuItem.subItems.map((sub, idx) => (
            <button
              key={sub.href + idx}
              onClick={() => setLocation(sub.href)}
              className="px-3 py-1 text-xs rounded-md transition-all duration-200"
              style={{
                background: activeSubMenu === sub.href
                  ? 'linear-gradient(135deg, oklch(0.45 0.15 240), oklch(0.35 0.12 260))'
                  : 'oklch(0.18 0.03 260 / 60%)',
                border: activeSubMenu === sub.href
                  ? '1px solid oklch(0.6 0.18 240 / 60%)'
                  : '1px solid oklch(0.3 0.04 260 / 40%)',
                color: activeSubMenu === sub.href
                  ? 'oklch(0.95 0.02 195)'
                  : 'oklch(0.7 0.04 240)',
                boxShadow: activeSubMenu === sub.href
                  ? '0 0 10px oklch(0.7 0.2 240 / 25%)'
                  : 'none',
              }}
            >
              {sub.label}
            </button>
          ))}
        </div>
      )}

      {/* ===== 主內容區域 ===== */}
      <main className="flex-1 p-4">{children}</main>

      {/* ===== 底部狀態欄 ===== */}
      <footer className="px-4 py-1.5 flex items-center justify-between relative"
        style={{
          background: 'linear-gradient(180deg, oklch(0.12 0.03 260) 0%, oklch(0.1 0.025 260) 100%)',
          borderTop: '1px solid oklch(0.3 0.05 240 / 30%)',
        }}>
        {/* 底部霓虹線 */}
        <div className="absolute bottom-0 left-0 right-0 h-[1px]"
          style={{ background: 'linear-gradient(90deg, oklch(0.75 0.2 155 / 30%), oklch(0.7 0.2 240 / 50%), oklch(0.8 0.18 195 / 30%))' }}
        />
        <p className="text-[10px]" style={{ color: 'oklch(0.5 0.06 240)' }}>
          考勤管理系統 v1.0 - 單機離線版
        </p>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: 'oklch(0.75 0.2 155)', boxShadow: '0 0 6px oklch(0.75 0.2 155 / 60%)' }} />
            <span className="text-[10px]" style={{ color: 'oklch(0.65 0.1 155)' }}>系統正常</span>
          </div>
          <p className="text-[10px]" style={{ color: 'oklch(0.5 0.06 240)' }}>
            數據存儲：本地
          </p>
        </div>
      </footer>
    </div>
  );
}
