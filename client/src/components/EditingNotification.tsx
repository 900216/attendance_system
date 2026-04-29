import React, { useState, useEffect } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export interface EditingUser {
  userId: string;
  userName: string;
  deviceId: string;
  resourceId: string;
  startTime: number;
}

export interface EditingNotificationProps {
  editingUsers: EditingUser[];
  onDismiss?: (userId: string) => void;
}

/**
 * 實時編輯通知組件
 * 顯示其他用戶正在編輯的資源
 */
export function EditingNotification({
  editingUsers,
  onDismiss,
}: EditingNotificationProps) {
  const [visibleUsers, setVisibleUsers] = useState<EditingUser[]>(editingUsers);

  useEffect(() => {
    setVisibleUsers(editingUsers);
  }, [editingUsers]);

  const handleDismiss = (userId: string) => {
    setVisibleUsers(prev => prev.filter(u => u.userId !== userId));
    onDismiss?.(userId);
  };

  if (visibleUsers.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 space-y-2 max-w-md z-50">
      {visibleUsers.map(user => (
        <Alert key={`${user.userId}-${user.deviceId}`} className="bg-blue-50 border-blue-200">
          <AlertCircle className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-sm text-blue-800 flex items-center justify-between">
            <span>
              <strong>{user.userName}</strong> 正在編輯 <strong>{user.resourceId}</strong>
            </span>
            <button
              onClick={() => handleDismiss(user.userId)}
              className="ml-2 hover:opacity-70"
            >
              <X className="h-4 w-4" />
            </button>
          </AlertDescription>
        </Alert>
      ))}
    </div>
  );
}

export default EditingNotification;
