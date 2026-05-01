/**
 * 編輯鎖定機制 - 防止多用戶同時編輯同一資源
 */

export interface EditLock {
  resourceId: string;
  userId: string;
  deviceId: string;
  lockedAt: number;
  expiresAt: number;
}

export class EditLockManager {
  private locks: Map<string, EditLock> = new Map();
  private lockTimeout = 30000; // 30 秒

  /**
   * 獲取編輯鎖定
   */
  acquireLock(resourceId: string, userId: string, deviceId: string): EditLock | null {
    const existingLock = this.locks.get(resourceId);

    // 如果已有鎖定且未過期，拒絕
    if (existingLock && existingLock.expiresAt > Date.now()) {
      if (existingLock.userId !== userId || existingLock.deviceId !== deviceId) {
        return null; // 被其他用戶鎖定
      }
    }

    // 創建新鎖定
    const lock: EditLock = {
      resourceId,
      userId,
      deviceId,
      lockedAt: Date.now(),
      expiresAt: Date.now() + this.lockTimeout,
    };

    this.locks.set(resourceId, lock);
    console.log(`[EditLock] Lock acquired: ${resourceId} by ${userId} (${deviceId})`);
    return lock;
  }

  /**
   * 續租鎖定
   */
  renewLock(resourceId: string, userId: string, deviceId: string): boolean {
    const lock = this.locks.get(resourceId);

    if (!lock) {
      return false;
    }

    // 只允許鎖定者續租
    if (lock.userId !== userId || lock.deviceId !== deviceId) {
      return false;
    }

    lock.expiresAt = Date.now() + this.lockTimeout;
    console.log(`[EditLock] Lock renewed: ${resourceId}`);
    return true;
  }

  /**
   * 釋放鎖定
   */
  releaseLock(resourceId: string, userId: string, deviceId: string): boolean {
    const lock = this.locks.get(resourceId);

    if (!lock) {
      return false;
    }

    // 只允許鎖定者釋放
    if (lock.userId !== userId || lock.deviceId !== deviceId) {
      return false;
    }

    this.locks.delete(resourceId);
    console.log(`[EditLock] Lock released: ${resourceId}`);
    return true;
  }

  /**
   * 獲取鎖定信息
   */
  getLock(resourceId: string): EditLock | null {
    const lock = this.locks.get(resourceId);

    if (!lock) {
      return null;
    }

    // 檢查是否過期
    if (lock.expiresAt <= Date.now()) {
      this.locks.delete(resourceId);
      return null;
    }

    return lock;
  }

  /**
   * 清理過期鎖定
   */
  cleanupExpiredLocks() {
    const now = Date.now();
    let cleaned = 0;

    for (const [resourceId, lock] of Array.from(this.locks.entries())) {
      if (lock.expiresAt <= now) {
        this.locks.delete(resourceId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      console.log(`[EditLock] Cleaned up ${cleaned} expired locks`);
    }
  }

  /**
   * 獲取所有活躍鎖定
   */
  getActiveLocks(): EditLock[] {
    this.cleanupExpiredLocks();
    return Array.from(this.locks.values() as any);
  }
}

// 全局實例
export const editLockManager = new EditLockManager();

// 定期清理過期鎖定
setInterval(() => {
  editLockManager.cleanupExpiredLocks();
}, 10000); // 每 10 秒清理一次
