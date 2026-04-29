/**
 * 同步狀態指示器組件
 * 顯示連線狀態、同步進度、待處理變更數
 */

import React from 'react';
import { SyncState } from '@/lib/syncClient';
import { Wifi, WifiOff, Cloud, CloudOff, AlertCircle } from 'lucide-react';

interface SyncStatusIndicatorProps {
  state: SyncState;
  showDetails?: boolean;
}

export default function SyncStatusIndicator({
  state,
  showDetails = false,
}: SyncStatusIndicatorProps) {
  const getStatusColor = () => {
    if (!state.isOnline) return 'text-red-500';
    if (!state.isConnected) return 'text-yellow-500';
    return 'text-green-500';
  };

  const getStatusLabel = () => {
    if (!state.isOnline) return '離線';
    if (!state.isConnected) return '連接中...';
    return '已連接';
  };

  const getStatusIcon = () => {
    if (!state.isOnline) return <WifiOff className="w-4 h-4" />;
    if (!state.isConnected) return <Cloud className="w-4 h-4" />;
    return <Wifi className="w-4 h-4" />;
  };

  const lastSyncTime = new Date(state.lastSync).toLocaleTimeString('zh-TW');

  return (
    <div className="flex items-center gap-2">
      {/* 主狀態指示器 */}
      <div className={`flex items-center gap-1 ${getStatusColor()}`}>
        {getStatusIcon()}
        <span className="text-xs font-medium">{getStatusLabel()}</span>
      </div>

      {/* 待處理變更 */}
      {state.pendingChanges > 0 && (
        <div className="flex items-center gap-1 text-orange-500">
          <AlertCircle className="w-4 h-4" />
          <span className="text-xs font-medium">{state.pendingChanges} 個待同步</span>
        </div>
      )}

      {/* 詳細信息 */}
      {showDetails && (
        <div className="text-xs text-gray-500">
          <span>最後同步: {lastSyncTime}</span>
          {state.connectedDevices > 1 && (
            <span className="ml-2">({state.connectedDevices} 個裝置)</span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * 同步狀態浮窗組件
 * 在頁面右下角顯示同步狀態
 */
interface SyncStatusFloatProps {
  state: SyncState;
}

export function SyncStatusFloat({ state }: SyncStatusFloatProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);

  const getStatusColor = () => {
    if (!state.isOnline) return 'bg-red-100 border-red-300';
    if (!state.isConnected) return 'bg-yellow-100 border-yellow-300';
    return 'bg-green-100 border-green-300';
  };

  const getStatusBgColor = () => {
    if (!state.isOnline) return 'bg-red-500';
    if (!state.isConnected) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {/* 展開狀態 */}
      {isExpanded && (
        <div
          className={`mb-2 p-3 rounded-lg border ${getStatusColor()} shadow-lg max-w-xs`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-sm">同步狀態</span>
            <button
              onClick={() => setIsExpanded(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span>連線狀態:</span>
              <span className="font-medium">
                {state.isOnline ? '在線' : '離線'}
              </span>
            </div>

            <div className="flex justify-between">
              <span>WebSocket:</span>
              <span className="font-medium">
                {state.isConnected ? '已連接' : '未連接'}
              </span>
            </div>

            {state.pendingChanges > 0 && (
              <div className="flex justify-between">
                <span>待同步:</span>
                <span className="font-medium text-orange-600">
                  {state.pendingChanges} 個
                </span>
              </div>
            )}

            <div className="flex justify-between">
              <span>最後同步:</span>
              <span className="font-medium">
                {new Date(state.lastSync).toLocaleTimeString('zh-TW')}
              </span>
            </div>

            {state.connectedDevices > 1 && (
              <div className="flex justify-between">
                <span>連接裝置:</span>
                <span className="font-medium">{state.connectedDevices} 個</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 浮窗按鈕 */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`w-12 h-12 rounded-full ${getStatusBgColor()} text-white shadow-lg flex items-center justify-center hover:shadow-xl transition-shadow`}
        title="同步狀態"
      >
        {!state.isOnline ? (
          <WifiOff className="w-6 h-6" />
        ) : !state.isConnected ? (
          <Cloud className="w-6 h-6" />
        ) : (
          <Wifi className="w-6 h-6" />
        )}

        {/* 待同步指示器 */}
        {state.pendingChanges > 0 && (
          <div className="absolute top-0 right-0 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
            {state.pendingChanges > 9 ? '9+' : state.pendingChanges}
          </div>
        )}
      </button>
    </div>
  );
}
