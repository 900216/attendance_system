/**
 * 登入頁面
 * 設計風格：現代企業應用，清晰簡潔的表單設計
 * 功能：員工帳號登入，支持本地認證
 */

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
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
      toast.error('請輸入員工編號');
      return;
    }

    if (!password.trim()) {
      toast.error('請輸入密碼');
      return;
    }

    if (employeeId.length !== 6) {
      toast.error('員工編號必須為 6 位數字');
      return;
    }

    setIsLoading(true);

    try {
      // 模擬登入驗證（實際應連接後端）
      // 這裡使用簡單的本地驗證邏輯
      const user = {
        id: employeeId,
        name: `員工 ${employeeId}`,
        position: 'Staff',
        department: 'General',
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

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleLogin(e as any);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* 系統標題 */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">
            考勤管理系統
          </h1>
          <p className="text-muted-foreground">
            Rostering System
          </p>
        </div>

        {/* 登入卡片 */}
        <Card className="p-8 shadow-lg border-border/50">
          <form onSubmit={handleLogin} className="space-y-6">
            {/* 員工編號 */}
            <div className="space-y-2">
              <label htmlFor="employeeId" className="block text-sm font-medium text-foreground">
                員工編號
              </label>
              <Input
                id="employeeId"
                type="text"
                placeholder="輸入 6 位數字編號"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
                maxLength={6}
                className="text-base"
              />
              <p className="text-xs text-muted-foreground">
                編號為 6 位數字，不包含 p 或其他字符
              </p>
            </div>

            {/* 密碼 */}
            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-medium text-foreground">
                密碼
              </label>
              <Input
                id="password"
                type="password"
                placeholder="輸入密碼"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={isLoading}
                className="text-base"
              />
            </div>

            {/* 登入按鈕 */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-2 h-10"
            >
              {isLoading ? '登入中...' : '登入'}
            </Button>

            {/* 提示信息 */}
            <div className="bg-accent/10 border border-accent/20 rounded-md p-4">
              <p className="text-xs text-foreground/70 leading-relaxed">
                <strong>演示帳號：</strong>任意 6 位數字（如 111111）<br />
                <strong>演示密碼：</strong>任意密碼<br />
                <span className="text-muted-foreground">此為離線系統，數據存儲在本地</span>
              </p>
            </div>
          </form>
        </Card>

        {/* 系統信息 */}
        <div className="mt-8 text-center text-xs text-muted-foreground space-y-1">
          <p>© 2024 考勤管理系統 - 單機版</p>
          <p>本系統使用本地存儲，無需網絡連接</p>
        </div>
      </div>
    </div>
  );
}
