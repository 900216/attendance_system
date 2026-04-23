import { Button } from '@/components/ui/button';
import { useLocation } from 'wouter';
import { AlertCircle } from 'lucide-react';

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="text-center max-w-md">
        <AlertCircle size={64} className="mx-auto mb-4 text-destructive/50" />
        <h1 className="text-4xl font-bold text-foreground mb-2">404</h1>
        <p className="text-lg text-muted-foreground mb-4">頁面未找到</p>
        <p className="text-sm text-muted-foreground mb-6">
          您訪問的頁面不存在或已被移除
        </p>
        <Button
          onClick={() => setLocation('/dashboard')}
          className="bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          返回儀表板
        </Button>
      </div>
    </div>
  );
}
