/*
 * 系統佈局組件 - 鮮豔科技風格
 * 深色背景 + 霓虹發光導航 + 科技感邊框
 * 支持角色型存取控制（RBAC）
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';
import { useSyncClient } from '@/lib/syncClient';
import { SyncStatusFloat } from './SyncStatusIndicator';

interface SubMenuItem {
  label: string;
  href: string;
  requiredRole?: 'admin' | 'staff'; // 所需角色，undefined 表示所有角色可見
}

interface MenuItem {
  label: string;
  key: string;
  requiredRole?: 'admin' | 'staff'; // 所需角色，undefined 表示所有角色可見
  subItems: SubMenuItem[];
}

const menuConfig: MenuItem[] = [
  {
    label: '出勤管理',
    key: 'attendance',
    subItems: [
      { label: '簽到/簽退', href: '/attendance' },
      { label: '出勤記錄查詢', href: '/attendance' },
      { label: '加退保作業後查詢', href: '/insurance-query', requiredRole: 'admin' },
    ],
  },
  {
    label: '班表作業',
    key: 'scheduling',
    subItems: [
      { label: '安排班表', href: '/scheduling', requiredRole: 'admin' },
      { label: '開啟本週費用排班表', href: '/scheduling?tab=cost', requiredRole: 'admin' },
      { label: '列印本週班表', href: '/scheduling?tab=print', requiredRole: 'admin' },
      { label: '查詢班表', href: '/scheduling?view=staff' },
      { label: '休假管理', href: '/leave-management', requiredRole: 'admin' },
    ],
  },
  {
    label: '員工資料',
    key: 'employees',
    requiredRole: 'admin',
    subItems: [
      { label: '員工基本資料維護', href: '/employees' },
      { label: '加退保管理', href: '/insurance-management' },
      { label: '加保作業', href: '/insurance-query?tab=add' },
      { label: '退保作業', href: '/insurance-query?tab=remove' },
      { label: '員工基本資料查詢', href: '/employees' },
    ],
  },
  {
    label: '系統管理',
    key: 'system',
    requiredRole: 'admin',
    subItems: [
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
  backgroundColor?: string;
}

export default function SystemLayout({
  children,
  activeMenu,
  activeSubMenu,
  backgroundColor = '#fef3c7',
}: SystemLayoutProps) {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);
  const [deviceId] = useState(() => `device-${Math.random().toString(36).substr(2, 9)}`);
  const syncState = useSyncClient(user?.id || '', deviceId);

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

  // 根據用戶角色過濾菜單
  const canAccessMenu = (menu: MenuItem) => {
    if (!menu.requiredRole) return true; // 無限制
    return user?.role === menu.requiredRole; // 檢查角色
  };

  const canAccessSubMenu = (subMenu: SubMenuItem) => {
    if (!subMenu.requiredRole) return true; // 無限制
    return user?.role === subMenu.requiredRole; // 檢查角色
  };

  const filteredMenus = menuConfig.filter(canAccessMenu);

  if (!user) {
    return null;
  }

  const activeMenuItem = filteredMenus.find((m) => m.key === activeMenu);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: backgroundColor }}>
      {/* 同步狀態浮窗 */}
      <SyncStatusFloat state={syncState.state} />
      {/* ===== 頂部系統標題欄 ===== */}
      <header className="relative z-40" style={{ background: 'linear-gradient(180deg, #fef3c7 0%, #fde68a 100%)' }}>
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
                {formatDate(currentTime)}
              </p>
              <p className="text-xs font-mono" style={{ color: 'oklch(0.7 0.1 195)' }}>
                {formatTime(currentTime)}
              </p>
            </div>

            <div className="text-right border-l border-blue-500/30 pl-4">
              <p className="text-xs font-semibold" style={{ color: 'oklch(0.8 0.12 195)' }}>
                {user?.name} ({user?.id})
              </p>
              <p className="text-[10px]" style={{ color: 'oklch(0.65 0.1 195)' }}>
                {user?.role === 'admin' ? '管理員' : '一般職員'}
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="px-3 py-1.5 text-xs font-medium rounded-lg"
              style={{
                background: 'linear-gradient(135deg, oklch(0.5 0.15 10), oklch(0.4 0.12 350))',
                color: 'white',
              }}
            >
              登出
            </button>
          </div>
        </div>

        {/* 第二行：主菜單 */}
        <nav className="relative z-50 flex items-center gap-1 px-4 py-1.5 border-t border-blue-500/20 overflow-visible">
          {filteredMenus.map((menu) => (
            <div
              key={menu.key}
              className="relative group"
              onMouseEnter={() => setHoveredMenu(menu.key)}
              onMouseLeave={() => setHoveredMenu(null)}
            >
              <button
                className="px-3 py-1.5 text-xs font-medium rounded-t-lg transition-all"
                style={{
                  background: activeMenu === menu.key
                    ? 'linear-gradient(180deg, oklch(0.25 0.08 240), oklch(0.2 0.06 260))'
                    : 'transparent',
                  color: activeMenu === menu.key ? 'oklch(0.85 0.15 195)' : 'oklch(0.7 0.1 195)',
                  boxShadow: activeMenu === menu.key ? '0 0 12px oklch(0.7 0.2 240 / 40%)' : 'none',
                }}
              >
                {menu.label}
              </button>

              {/* 子菜單 */}
              {hoveredMenu === menu.key && (
                <div className="absolute top-full left-0 mt-0 bg-[#1a1f3a]/95 backdrop-blur-sm border border-blue-500/30 rounded-b-lg shadow-lg z-[9999] min-w-max">
                  {menu.subItems.filter(canAccessSubMenu).map((subItem, idx) => (
                    <a
                      key={idx}
                      href={subItem.href}
                      className="block px-4 py-2 text-xs hover:bg-blue-500/20 transition-colors whitespace-nowrap"
                      style={{
                        color: activeSubMenu === subItem.href ? 'oklch(0.85 0.15 195)' : 'oklch(0.7 0.1 195)',
                        borderBottom: idx < menu.subItems.filter(canAccessSubMenu).length - 1 ? '1px solid oklch(0.2 0.02 240)' : 'none',
                      }}
                    >
                      {subItem.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
      </header>

      {/* 主內容區 */}
      <main className="relative z-10 flex-1 overflow-auto" style={{ background: 'oklch(0.16 0.02 260)' }}>
        {children}
      </main>
    </div>
  );
}
