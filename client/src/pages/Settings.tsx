/**
 * 系統設置頁面
 * 功能：個人資料、系統配置、數據管理
 */

import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { localStorage_util } from '@/lib/storage';
import { toast } from 'sonner';
import {
  ChevronLeft,
  Download,
  Upload,
  RotateCcw,
  Settings as SettingsIcon,
  User,
  Database,
} from 'lucide-react';

export default function Settings() {
  const [, setLocation] = useLocation();
  const [user, setUser] = useState<any>(null);
  const [preferences, setPreferences] = useState<any>({});

  useEffect(() => {
    const currentUser = localStorage_util.getUser();
    if (!currentUser) {
      setLocation('/login');
      return;
    }
    setUser(currentUser);

    const prefs = localStorage_util.getPreferences();
    setPreferences(prefs);
  }, [setLocation]);

  const handleSavePreferences = () => {
    localStorage_util.setPreferences(preferences);
    toast.success('設置已保存');
  };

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
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `考勤系統備份_${new Date().toISOString().split('T')[0]}.json`
    );
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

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

          if (data.employees) {
            localStorage.setItem('employees', JSON.stringify(data.employees));
          }
          if (data.schedules) {
            localStorage.setItem('schedules', JSON.stringify(data.schedules));
          }
          if (data.attendance) {
            localStorage.setItem('attendance', JSON.stringify(data.attendance));
          }

          toast.success('數據已導入');
          window.location.reload();
        } catch (error) {
          toast.error('導入失敗，請檢查文件格式');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleClearData = () => {
    if (
      confirm(
        '確定要清除所有數據嗎？此操作無法撤銷。\n\n請確保您已備份重要數據。'
      )
    ) {
      localStorage.removeItem('employees');
      localStorage.removeItem('schedules');
      localStorage.removeItem('attendance');
      toast.success('所有數據已清除');
      window.location.reload();
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 頂部導航 */}
      <header className="bg-card border-b border-border px-8 py-4 flex items-center gap-4">
        <button
          onClick={() => setLocation('/dashboard')}
          className="p-2 hover:bg-secondary rounded-md transition-colors"
        >
          <ChevronLeft size={24} className="text-foreground" />
        </button>
        <h1 className="text-2xl font-bold text-foreground">系統設置</h1>
      </header>

      <div className="p-8 max-w-4xl mx-auto">
        {/* 個人資料 */}
        <Card className="p-6 mb-6 border-border/50">
          <div className="flex items-center gap-3 mb-6">
            <User size={24} className="text-primary" />
            <h2 className="text-xl font-semibold text-foreground">個人資料</h2>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  員工編號
                </label>
                <Input value={user.id} disabled className="bg-secondary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  姓名
                </label>
                <Input value={user.name} disabled className="bg-secondary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  職位
                </label>
                <Input value={user.position} disabled className="bg-secondary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  部門
                </label>
                <Input value={user.department} disabled className="bg-secondary" />
              </div>
            </div>
          </div>
        </Card>

        {/* 系統偏好設置 */}
        <Card className="p-6 mb-6 border-border/50">
          <div className="flex items-center gap-3 mb-6">
            <SettingsIcon size={24} className="text-primary" />
            <h2 className="text-xl font-semibold text-foreground">系統偏好</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                <input
                  type="checkbox"
                  checked={preferences.notifications ?? true}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      notifications: e.target.checked,
                    })
                  }
                  className="mr-2"
                />
                啟用通知提醒
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                <input
                  type="checkbox"
                  checked={preferences.autoSave ?? true}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      autoSave: e.target.checked,
                    })
                  }
                  className="mr-2"
                />
                自動保存數據
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                <input
                  type="checkbox"
                  checked={preferences.darkMode ?? false}
                  onChange={(e) =>
                    setPreferences({
                      ...preferences,
                      darkMode: e.target.checked,
                    })
                  }
                  className="mr-2"
                />
                深色模式（即將推出）
              </label>
            </div>

            <Button
              onClick={handleSavePreferences}
              className="bg-primary hover:bg-primary/90 text-primary-foreground mt-4"
            >
              保存設置
            </Button>
          </div>
        </Card>

        {/* 數據管理 */}
        <Card className="p-6 mb-6 border-border/50">
          <div className="flex items-center gap-3 mb-6">
            <Database size={24} className="text-primary" />
            <h2 className="text-xl font-semibold text-foreground">數據管理</h2>
          </div>

          <div className="space-y-4">
            <div className="bg-secondary/30 border border-border/30 rounded-lg p-4">
              <p className="text-sm text-foreground mb-3">
                本系統所有數據存儲在您的設備本地，不會上傳到任何服務器。
              </p>
              <p className="text-sm text-muted-foreground">
                您可以隨時備份或導入數據。建議定期備份重要數據。
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button
                onClick={handleExportData}
                variant="outline"
                className="border-border gap-2 justify-center"
              >
                <Download size={18} />
                導出數據
              </Button>
              <Button
                onClick={handleImportData}
                variant="outline"
                className="border-border gap-2 justify-center"
              >
                <Upload size={18} />
                導入數據
              </Button>
            </div>
          </div>
        </Card>

        {/* 危險操作 */}
        <Card className="p-6 border-destructive/20 bg-destructive/5">
          <div className="flex items-center gap-3 mb-6">
            <RotateCcw size={24} className="text-destructive" />
            <h2 className="text-xl font-semibold text-foreground">危險操作</h2>
          </div>

          <div className="space-y-4">
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
              <p className="text-sm text-foreground font-medium mb-2">
                ⚠️ 清除所有數據
              </p>
              <p className="text-sm text-muted-foreground mb-3">
                此操作將永久刪除所有員工、排班和出勤記錄。此操作無法撤銷。
              </p>
              <Button
                onClick={handleClearData}
                className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              >
                清除所有數據
              </Button>
            </div>
          </div>
        </Card>

        {/* 系統信息 */}
        <Card className="p-6 border-border/50 mt-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">系統信息</h2>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong>系統名稱：</strong>考勤管理系統 (Rostering System)
            </p>
            <p>
              <strong>版本：</strong>1.0.0
            </p>
            <p>
              <strong>運行模式：</strong>單機離線版
            </p>
            <p>
              <strong>數據存儲：</strong>本地 LocalStorage
            </p>
            <p>
              <strong>最後更新：</strong>{new Date().toLocaleDateString('zh-TW')}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
