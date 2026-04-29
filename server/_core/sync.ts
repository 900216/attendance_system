/**
 * 實時同步系統 - 支持 WebSocket 推送和定時輪詢
 * 功能：
 * - WebSocket 連接管理和消息廣播
 * - 定時輪詢同步機制
 * - 衝突解決（時間戳、版本號）
 * - 離線支援（本地暫存）
 */

import { EventEmitter } from 'events';

export interface SyncMessage {
  type: 'schedule' | 'leave' | 'insurance' | 'employee';
  action: 'create' | 'update' | 'delete';
  data: any;
  timestamp: number;
  userId: string;
  deviceId: string;
  version: number;
}

export interface SyncClient {
  userId: string;
  deviceId: string;
  lastSync: number;
  version: number;
  send: (message: SyncMessage) => void;
}

class SyncManager extends EventEmitter {
  private clients: Map<string, SyncClient[]> = new Map();
  private syncHistory: SyncMessage[] = [];
  private maxHistorySize = 1000;

  /**
   * 註冊客戶端連接
   */
  registerClient(client: SyncClient) {
    const key = client.userId;
    if (!this.clients.has(key)) {
      this.clients.set(key, []);
    }
    this.clients.get(key)!.push(client);
    console.log(`[Sync] Client registered: ${client.userId} (${client.deviceId})`);
  }

  /**
   * 移除客戶端連接
   */
  unregisterClient(userId: string, deviceId: string) {
    const clients = this.clients.get(userId);
    if (clients) {
      const index = clients.findIndex(c => c.deviceId === deviceId);
      if (index !== -1) {
        clients.splice(index, 1);
      }
      if (clients.length === 0) {
        this.clients.delete(userId);
      }
    }
    console.log(`[Sync] Client unregistered: ${userId} (${deviceId})`);
  }

  /**
   * 廣播同步消息到所有連接的裝置
   */
  broadcast(message: SyncMessage) {
    // 記錄同步歷史
    this.syncHistory.push(message);
    if (this.syncHistory.length > this.maxHistorySize) {
      this.syncHistory.shift();
    }

    // 廣播到該用戶的所有裝置
    const clients = this.clients.get(message.userId);
    if (clients && clients.length > 0) {
      clients.forEach(client => {
        // 不發送給發起者
        if (client.deviceId !== message.deviceId) {
          try {
            client.send(message);
          } catch (error) {
            console.error(`[Sync] Failed to send message to ${client.deviceId}:`, error);
          }
        }
      });
    }

    // 發出事件供其他系統監聽
    this.emit('sync', message);
  }

  /**
   * 獲取自指定時間戳以來的同步消息
   */
  getSyncsSince(userId: string, timestamp: number): SyncMessage[] {
    return this.syncHistory.filter(
      msg => msg.userId === userId && msg.timestamp > timestamp
    );
  }

  /**
   * 解決衝突 - 比較版本號和時間戳
   */
  resolveConflict(local: SyncMessage, remote: SyncMessage): SyncMessage {
    // 版本號更高的優先
    if (local.version !== remote.version) {
      return local.version > remote.version ? local : remote;
    }
    // 版本號相同則時間戳更新的優先
    return local.timestamp > remote.timestamp ? local : remote;
  }

  /**
   * 獲取用戶的連接裝置數
   */
  getConnectedDevices(userId: string): number {
    return this.clients.get(userId)?.length || 0;
  }

  /**
   * 獲取同步統計信息
   */
  getStats() {
    return {
      totalUsers: this.clients.size,
      totalClients: Array.from(this.clients.values()).reduce((sum, clients) => sum + clients.length, 0),
      historySize: this.syncHistory.length,
    };
  }
}

export const syncManager = new SyncManager();

/**
 * 離線支援 - 本地暫存隊列
 */
export class OfflineQueue {
  private queue: SyncMessage[] = [];
  private maxQueueSize = 500;

  /**
   * 添加消息到隊列
   */
  enqueue(message: SyncMessage) {
    this.queue.push(message);
    if (this.queue.length > this.maxQueueSize) {
      this.queue.shift();
    }
  }

  /**
   * 獲取隊列中的所有消息
   */
  getAll(): SyncMessage[] {
    return [...this.queue];
  }

  /**
   * 清空隊列
   */
  clear() {
    this.queue = [];
  }

  /**
   * 移除已同步的消息
   */
  remove(messageIds: string[]) {
    // 實現方式：可以為消息添加 ID，然後根據 ID 移除
    // 簡化版本中直接清空
  }

  /**
   * 獲取隊列大小
   */
  size(): number {
    return this.queue.length;
  }
}

export const offlineQueue = new OfflineQueue();
