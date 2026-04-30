import { useEffect, useCallback } from 'react';
import { useSyncClient } from './syncClient';

export interface RemoteUpdate {
  type: 'schedule' | 'leave' | 'insurance';
  action: 'create' | 'update' | 'delete';
  data: any;
  deviceId: string;
  userId: string;
  conflictResolved?: boolean;
  conflictReason?: string;
}

export interface UseSyncReceiverOptions {
  onScheduleUpdate?: (update: RemoteUpdate) => void;
  onLeaveUpdate?: (update: RemoteUpdate) => void;
  onInsuranceUpdate?: (update: RemoteUpdate) => void;
  onConflict?: (conflict: { type: string; reason: string }) => void;
}

/**
 * Hook 用於監聽遠端同步事件並自動更新本地狀態
 */
export function useSyncReceiver(userId: string, deviceId: string, options: UseSyncReceiverOptions = {}) {
  const syncClient = useSyncClient(userId, deviceId);

  // 處理遠端更新
  const handleRemoteUpdate = useCallback((message: any) => {
    // 跳過自己發送的消息
    if (message.deviceId === deviceId) {
      return;
    }

    console.log('[SyncReceiver] Remote update received:', message);

    const update: RemoteUpdate = {
      type: message.type,
      action: message.action,
      data: message.data,
      deviceId: message.deviceId,
      userId: message.userId,
      conflictResolved: message.conflictResolved,
      conflictReason: message.conflictReason,
    };

    // 如果是衝突解決的更新，通知應用
    if (update.conflictResolved) {
      options.onConflict?.({
        type: update.type,
        reason: update.conflictReason || 'Conflict resolved',
      });
    }

    // 根據類型分發更新
    switch (update.type) {
      case 'schedule':
        options.onScheduleUpdate?.(update);
        break;
      case 'leave':
        options.onLeaveUpdate?.(update);
        break;
      case 'insurance':
        options.onInsuranceUpdate?.(update);
        break;
    }
  }, [deviceId, options]);

  // 設置監聽器
  useEffect(() => {
    syncClient.onSync(handleRemoteUpdate);
  }, [syncClient, handleRemoteUpdate]);

  return {
    isConnected: syncClient.state.isConnected,
    isPending: syncClient.state.pendingChanges > 0,
    isOffline: !syncClient.state.isOnline,
  };
}
