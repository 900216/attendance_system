import { useEffect, useRef, useState, useCallback } from 'react';

export interface EditLockState {
  isLocked: boolean;
  lockedBy?: string;
  lockedAt?: number;
  expiresAt?: number;
}

/**
 * Hook 用於管理編輯鎖定
 */
export function useEditLock(resourceId: string, userId: string, deviceId: string) {
  const [lockState, setLockState] = useState<EditLockState>({ isLocked: false });
  const renewIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // 獲取編輯鎖定
  const acquireLock = useCallback(async () => {
    try {
      const response = await fetch('/api/sync/lock/acquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resourceId, userId, deviceId }),
        credentials: 'include',
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('[EditLock] Failed to acquire lock:', error);
        setLockState({
          isLocked: true,
          lockedBy: error.lockedBy,
          lockedAt: error.lockedAt,
        });
        return false;
      }

      const data = await response.json();
      setLockState({ isLocked: true });

      // 開始續租計時器
      if (renewIntervalRef.current) {
        clearInterval(renewIntervalRef.current);
      }

      renewIntervalRef.current = setInterval(() => {
        renewLock();
      }, 10000); // 每 10 秒續租一次

      return true;
    } catch (error) {
      console.error('[EditLock] Acquire error:', error);
      return false;
    }
  }, [resourceId, userId, deviceId]);

  // 續租編輯鎖定
  const renewLock = useCallback(async () => {
    try {
      const response = await fetch('/api/sync/lock/renew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resourceId, userId, deviceId }),
        credentials: 'include',
      });

      if (!response.ok) {
        console.error('[EditLock] Failed to renew lock');
        return false;
      }

      return true;
    } catch (error) {
      console.error('[EditLock] Renew error:', error);
      return false;
    }
  }, [resourceId, userId, deviceId]);

  // 釋放編輯鎖定
  const releaseLock = useCallback(async () => {
    try {
      if (renewIntervalRef.current) {
        clearInterval(renewIntervalRef.current);
        renewIntervalRef.current = null;
      }

      const response = await fetch('/api/sync/lock/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resourceId, userId, deviceId }),
        credentials: 'include',
      });

      if (!response.ok) {
        console.error('[EditLock] Failed to release lock');
        return false;
      }

      setLockState({ isLocked: false });
      return true;
    } catch (error) {
      console.error('[EditLock] Release error:', error);
      return false;
    }
  }, [resourceId, userId, deviceId]);

  // 檢查鎖定狀態
  const checkLockStatus = useCallback(async () => {
    try {
      const response = await fetch(`/api/sync/lock/${resourceId}`, {
        credentials: 'include',
      });

      if (!response.ok) {
        return;
      }

      const data = await response.json();
      if (data.lock) {
        setLockState({
          isLocked: true,
          lockedBy: data.lock.userId,
          lockedAt: data.lock.lockedAt,
          expiresAt: data.lock.expiresAt,
        });
      } else {
        setLockState({ isLocked: false });
      }
    } catch (error) {
      console.error('[EditLock] Check status error:', error);
    }
  }, [resourceId]);

  // 清理資源
  useEffect(() => {
    return () => {
      if (renewIntervalRef.current) {
        clearInterval(renewIntervalRef.current);
      }
    };
  }, []);

  return {
    lockState,
    acquireLock,
    renewLock,
    releaseLock,
    checkLockStatus,
  };
}
