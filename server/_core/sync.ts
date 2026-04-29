/**
 * 同步管理系統 - 處理多裝置同步
 */

export type SyncState = 'connected' | 'pending' | 'offline';

export interface SyncMessage {
  userId: string;
  deviceId?: string;
  type: 'schedule' | 'leave' | 'insurance';
  action: 'create' | 'update' | 'delete';
  data: any;
  version?: number;
  timestamp?: number;
  conflictResolved?: boolean;
  conflictReason?: string;
}

export interface ClientConnection {
  userId: string;
  deviceId: string;
  send: (message: SyncMessage) => void;
}

/**
 * 同步管理器 - 管理客戶端連接和消息廣播
 */
export class SyncManager {
  private clients: Map<string, ClientConnection[]> = new Map();
  private messageHistory: Map<string, SyncMessage[]> = new Map();

  /**
   * 註冊客戶端
   */
  registerClient(userId: string, deviceId: string, send: (message: SyncMessage) => void) {
    const key = `${userId}`;
    if (!this.clients.has(key)) {
      this.clients.set(key, []);
    }
    const client: ClientConnection = { userId, deviceId, send };
    this.clients.get(key)!.push(client);
    console.log(`[Sync] Client registered: ${userId} (${deviceId})`);
    return () => this.unregisterClient(userId, deviceId);
  }

  /**
   * 註銷客戶端
   */
  unregisterClient(userId: string, deviceId: string) {
    const key = `${userId}`;
    const clients = this.clients.get(key);
    if (clients) {
      const index = clients.findIndex(c => c.deviceId === deviceId);
      if (index !== -1) {
        clients.splice(index, 1);
        console.log(`[Sync] Client unregistered: ${userId} (${deviceId})`);
      }
    }
  }

  /**
   * 廣播消息到其他裝置
   */
  broadcast(message: SyncMessage) {
    const key = `${message.userId}`;
    const clients = this.clients.get(key);
    
    // 記錄消息到歷史
    if (!this.messageHistory.has(key)) {
      this.messageHistory.set(key, []);
    }
    const history = this.messageHistory.get(key)!;
    history.push({ ...message, timestamp: message.timestamp || Date.now() });
    
    // 限制歷史大小
    if (history.length > 1000) {
      history.shift();
    }

    if (!clients) return;

    clients.forEach(client => {
      if (client.deviceId !== message.deviceId) {
        try {
          client.send(message);
        } catch (error) {
          console.error(`[Sync] Failed to send message to ${client.deviceId}:`, error);
        }
      }
    });
  }

  /**
   * 獲取自指定時間戳以來的消息
   */
  getSyncsSince(userId: string, lastSync: number): SyncMessage[] {
    const key = `${userId}`;
    const history = this.messageHistory.get(key) || [];
    return history.filter(msg => (msg.timestamp || 0) > lastSync);
  }

  /**
   * 獲取統計信息
   */
  getStats() {
    let totalClients = 0;
    let totalUsers = 0;
    this.clients.forEach(clients => {
      totalClients += clients.length;
      totalUsers++;
    });
    return { totalUsers, totalClients };
  }
}

/**
 * 離線隊列 - 暫存離線客戶端的消息
 */
export class OfflineQueue {
  private queue: SyncMessage[] = [];
  private maxSize = 1000;

  /**
   * 入隊
   */
  enqueue(message: SyncMessage) {
    this.queue.push(message);
    if (this.queue.length > this.maxSize) {
      this.queue.shift();
    }
  }

  /**
   * 出隊
   */
  dequeue(count: number): SyncMessage[] {
    return this.queue.splice(0, count);
  }

  /**
   * 獲取隊列大小
   */
  size(): number {
    return this.queue.length;
  }

  /**
   * 清空隊列
   */
  clear(): void {
    this.queue = [];
  }

  /**
   * 獲取所有消息
   */
  getAll(): SyncMessage[] {
    return [...this.queue];
  }
}

// 全局實例
export const syncManager = new SyncManager();
export const offlineQueue = new OfflineQueue();
