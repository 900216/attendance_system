import { EditLockState } from '@/lib/useEditLock';
import { Lock, AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface EditLockIndicatorProps {
  lockState: EditLockState;
  resourceName?: string;
}

/**
 * 編輯鎖定狀態指示器組件
 */
export function EditLockIndicator({ lockState, resourceName = 'Resource' }: EditLockIndicatorProps) {
  if (!lockState.isLocked) {
    return null;
  }

  // 如果被其他用戶鎖定
  if (lockState.lockedBy && lockState.lockedBy !== 'current-user') {
    return (
      <Card className="bg-yellow-50 border-yellow-200 p-3 mb-4 flex items-center gap-2">
        <AlertCircle className="w-5 h-5 text-yellow-600" />
        <div className="text-sm text-yellow-800">
          <strong>{resourceName}</strong> 正在被 <strong>{lockState.lockedBy}</strong> 編輯
        </div>
      </Card>
    );
  }

  // 如果被當前用戶鎖定
  return (
    <Card className="bg-blue-50 border-blue-200 p-3 mb-4 flex items-center gap-2">
      <Lock className="w-5 h-5 text-blue-600" />
      <div className="text-sm text-blue-800">
        <strong>{resourceName}</strong> 已被您鎖定進行編輯
      </div>
    </Card>
  );
}
