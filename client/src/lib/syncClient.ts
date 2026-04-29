/**
 * 前端同步客戶端 - 支持 WebSocket、定時輪詢、離線支援
 */

import { useEffect, useRef, useState, useCallback } from 'react';

export interface SyncMessage {
  type: 'schedule' | 'leave' | 'insurance' | 'employee';
  action: 'create' | 'update' | 'delete';
  data: any;
  timestamp: number;
  userId: string;
  deviceId: string;
  version: number;
}

export interface SyncState {
  isConnected: boolean;
  isOnline: boolean;
  lastSync: number;
  pendingChanges: number;
  connectedDevices: number;
}

/**
 * 本地存儲管理 - 使用 IndexedDB 支持離線
 */
class LocalStorageManager {
  private dbName = 'AttendanceSync';
  private version = 1;
  private db: IDBDatabase | null = null;

  async init() {
    return new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('pendingSync')) {
          db.createObjectStore('pendingSync', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('syncHistory')) {
          db.createObjectStore('syncHistory', { keyPath: 'id', autoIncrement: true });
        }
      };
    });
  }

  async savePending(message: SyncMessage) {
    if (!this.db) return;
    const tx = this.db.transaction('pendingSync', 'readwrite');
    const store = tx.objectStore('pendingSync');
    return new Promise<void>((resolve, reject) => {
      const request = store.add(message);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async getPending(): Promise<SyncMessage[]> {
    if (!this.db) return [];
    const tx = this.db.transaction('pendingSync', 'readonly');
    const store = tx.objectStore('pendingSync');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async clearPending() {
    if (!this.db) return;
    const tx = this.db.transaction('pendingSync', 'readwrite');
    const store = tx.objectStore('pendingSync');
    return new Promise<void>((resolve, reject) => {
      const request = store.clear();
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async saveHistory(message: SyncMessage) {
    if (!this.db) return;
    const tx = this.db.transaction('syncHistory', 'readwrite');
    const store = tx.objectStore('syncHistory');
    return new Promise<void>((resolve, reject) => {
      const request = store.add(message);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }
}

const localStorageManager = new LocalStorageManager();

/**
 * 同步客戶端類
 */
export class SyncClient {
  private userId: string;
  private deviceId: string;
  private version: number = 1;
  private ws: WebSocket | null = null;
  private pollInterval: NodeJS.Timeout | null = null;
  private state: SyncState = {
    isConnected: false,
    isOnline: navigator.onLine,
    lastSync: Date.now(),
    pendingChanges: 0,
    connectedDevices: 0,
  };
  private listeners: Map<string, Function[]> = new Map();
  private pollIntervalMs = 5000; // 5 秒輪詢一次

  constructor(userId: string, deviceId: string) {
    this.userId = userId;
    this.deviceId = deviceId;
    this.init();
  }

  private async init() {
    await localStorageManager.init();
    this.setupEventListeners();
    this.connectWebSocket();
    this.startPolling();
  }

  private setupEventListeners() {
    window.addEventListener('online', () => this.onOnline());
    window.addEventListener('offline', () => this.onOffline());
  }

  /**
   * 連接 WebSocket
   */
  private connectWebSocket() {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/sync`;
      
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('[Sync] WebSocket connected');
        this.state.isConnected = true;
        this.emit('connected');
        this.sendPendingChanges();
      };

      this.ws.onmessage = (event) => {
        try {
          const message: SyncMessage = JSON.parse(event.data);
          this.handleSyncMessage(message);
        } catch (error) {
          console.error('[Sync] Failed to parse message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('[Sync] WebSocket error:', error);
        this.state.isConnected = false;
        this.emit('error', error);
      };

      this.ws.onclose = () => {
        console.log('[Sync] WebSocket closed');
        this.state.isConnected = false;
        this.emit('disconnected');
        // 嘗試重新連接
        setTimeout(() => this.connectWebSocket(), 3000);
      };
    } catch (error) {
      console.error('[Sync] Failed to connect WebSocket:', error);
      this.state.isConnected = false;
    }
  }

  /**
   * 開始定時輪詢
   */
  private startPolling() {
    this.pollInterval = setInterval(() => {
      if (this.state.isOnline && !this.state.isConnected) {
        this.pollForUpdates();
      }
    }, this.pollIntervalMs);
  }

  /**
   * 定時輪詢更新
   */
  private async pollForUpdates() {
    try {
      const response = await fetch('/api/sync/poll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: this.userId,
          lastSync: this.state.lastSync,
          version: this.version,
        }),
      });

      if (response.ok) {
        const messages: SyncMessage[] = await response.json();
        messages.forEach(msg => this.handleSyncMessage(msg));
      }
    } catch (error) {
      console.error('[Sync] Polling failed:', error);
    }
  }

  /**
   * 處理同步消息
   */
  private handleSyncMessage(message: SyncMessage) {
    // 更新版本號
    if (message.version > this.version) {
      this.version = message.version;
    }

    this.state.lastSync = Date.now();
    
    // 保存到本地歷史
    localStorageManager.saveHistory(message).catch(console.error);

    // 發出事件
    this.emit('sync', message);
  }

  /**
   * 發送同步消息
   */
  async sendSync(message: Omit<SyncMessage, 'timestamp' | 'userId' | 'deviceId' | 'version'>) {
    const fullMessage: SyncMessage = {
      ...message,
      timestamp: Date.now(),
      userId: this.userId,
      deviceId: this.deviceId,
      version: ++this.version,
    };

    if (this.state.isOnline) {
      // 在線：嘗試通過 WebSocket 發送
      if (this.state.isConnected && this.ws) {
        this.ws.send(JSON.stringify(fullMessage));
      } else {
        // WebSocket 不可用，使用 HTTP
        await this.sendViaHTTP(fullMessage);
      }
    } else {
      // 離線：保存到本地隊列
      await localStorageManager.savePending(fullMessage);
      this.state.pendingChanges++;
      this.emit('pending', this.state.pendingChanges);
    }

    await localStorageManager.saveHistory(fullMessage);
  }

  /**
   * 通過 HTTP 發送消息
   */
  private async sendViaHTTP(message: SyncMessage) {
    try {
      const response = await fetch('/api/sync/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (error) {
      console.error('[Sync] HTTP send failed:', error);
      // 失敗時保存到本地隊列
      await localStorageManager.savePending(message);
      this.state.pendingChanges++;
      this.emit('pending', this.state.pendingChanges);
    }
  }

  /**
   * 發送待處理的變更
   */
  private async sendPendingChanges() {
    const pending = await localStorageManager.getPending();
    for (const message of pending) {
      try {
        await this.sendViaHTTP(message);
      } catch (error) {
        console.error('[Sync] Failed to send pending:', error);
        break;
      }
    }
    await localStorageManager.clearPending();
    this.state.pendingChanges = 0;
    this.emit('pending', 0);
  }

  /**
   * 連線恢復
   */
  private onOnline() {
    console.log('[Sync] Back online');
    this.state.isOnline = true;
    this.emit('online');
    this.sendPendingChanges();
  }

  /**
   * 連線中斷
   */
  private onOffline() {
    console.log('[Sync] Offline');
    this.state.isOnline = false;
    this.emit('offline');
  }

  /**
   * 監聽事件
   */
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  /**
   * 發出事件
   */
  private emit(event: string, ...args: any[]) {
    const callbacks = this.listeners.get(event) || [];
    callbacks.forEach(cb => cb(...args));
  }

  /**
   * 獲取同步狀態
   */
  getState(): SyncState {
    return { ...this.state };
  }

  /**
   * 清理資源
   */
  destroy() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
    if (this.ws) {
      this.ws.close();
    }
  }
}

/**
 * React Hook - 使用同步客戶端
 */
export function useSyncClient(userId: string, deviceId: string) {
  const clientRef = useRef<SyncClient | null>(null);
  const [state, setState] = useState<SyncState>({
    isConnected: false,
    isOnline: navigator.onLine,
    lastSync: Date.now(),
    pendingChanges: 0,
    connectedDevices: 0,
  });

  useEffect(() => {
    const client = new SyncClient(userId, deviceId);
    clientRef.current = client;

    const updateState = () => setState(client.getState());

    client.on('connected', updateState);
    client.on('disconnected', updateState);
    client.on('online', updateState);
    client.on('offline', updateState);
    client.on('pending', updateState);
    client.on('sync', updateState);

    return () => {
      client.destroy();
    };
  }, [userId, deviceId]);

  const sendSync = useCallback(
    (message: Omit<SyncMessage, 'timestamp' | 'userId' | 'deviceId' | 'version'>) => {
      return clientRef.current?.sendSync(message);
    },
    []
  );

  const onSync = useCallback((callback: (message: SyncMessage) => void) => {
    clientRef.current?.on('sync', callback);
  }, []);

  return { state, sendSync, onSync };
}
