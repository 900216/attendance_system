import { editLockManager } from './editLocking';
/**
 * 同步路由 - 處理 WebSocket 和 HTTP 輪詢請求
 */
import { Router, Request, Response } from 'express';
import { syncManager, offlineQueue, SyncMessage } from './sync';
import { ConflictResolver, VersionControl, VersionedEntity } from './conflictResolver';

const router = Router();
const versionControl = new VersionControl();

/**
 * HTTP 輪詢端點 - 獲取自指定時間戳以來的更新
 */
router.post('/poll', (req: Request, res: Response) => {
  try {
    const { userId, lastSync, version } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'Missing userId' });
    }
    // 獲取自上次同步以來的所有消息
    const messages = syncManager.getSyncsSince(userId, lastSync);
    res.json(messages);
  } catch (error) {
    console.error('[Sync] Poll error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * HTTP 發送端點 - 接收客戶端的同步消息並進行衝突解決
 */
router.post('/send', (req: Request, res: Response) => {
  try {
    const message: SyncMessage = req.body;
    if (!message.userId || !message.type || !message.action) {
      return res.status(400).json({ error: 'Invalid message format' });
    }

    // 檢查是否存在版本衝突
    const resourceId = message.data?.id || `${message.type}-${message.data?.employeeId}-${message.data?.date}`;
    const currentVersion = versionControl.getCurrentVersion(resourceId);

    if (currentVersion && message.version) {
      // 檢測衝突
      const incomingEntity: VersionedEntity = {
        id: resourceId,
        version: message.version,
        timestamp: Date.now(),
        data: message.data,
        deviceId: message.deviceId || 'unknown',
        userId: message.userId,
      };

      if (ConflictResolver.detectConflict(currentVersion, incomingEntity)) {
        // 進行衝突解決
        const resolution = ConflictResolver.versionBased(currentVersion, incomingEntity);
        console.log(`[Sync] Conflict detected for ${resourceId}:`, resolution.reason);

        // 記錄收贏的版本
        versionControl.recordVersion(resolution.winner);

        // 更新消息中的數據為衝突解決結果
        message.data = resolution.winner.data;
        message.version = resolution.winner.version;
        message.conflictResolved = true;
        message.conflictReason = resolution.reason;
      } else {
        // 沒有衝突，記錄新版本
        const newEntity: VersionedEntity = {
          id: resourceId,
          version: message.version,
          timestamp: Date.now(),
          data: message.data,
          deviceId: message.deviceId || 'unknown',
          userId: message.userId,
        };
        versionControl.recordVersion(newEntity);
      }
    } else if (message.version) {
      // 第一次記錄版本
      const newEntity: VersionedEntity = {
        id: resourceId,
        version: message.version,
        timestamp: Date.now(),
        data: message.data,
        deviceId: message.deviceId || 'unknown',
        userId: message.userId,
      };
      versionControl.recordVersion(newEntity);
    }

    // 廣播到其他裝置
    syncManager.broadcast(message);
    // 如果有離線客戶端，也保存到離線隊列
    offlineQueue.enqueue(message);
    res.json({ success: true, conflictResolved: (message as any).conflictResolved });
  } catch (error) {
    console.error('[Sync] Send error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * 獲取同步統計信息
 */
router.get('/stats', (req: Request, res: Response) => {
  try {
    const stats = syncManager.getStats();
    res.json(stats);
  } catch (error) {
    console.error('[Sync] Stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * 獲取特定資源的版本歷史
 */
router.get('/history/:resourceId', (req: Request, res: Response) => {
  try {
    const { resourceId } = req.params;
    const history = versionControl.getVersionHistory(resourceId);
    res.json({ resourceId, history });
  } catch (error) {
    console.error('[Sync] History error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * 回滾到指定版本
 */
router.post('/rollback', (req: Request, res: Response) => {
  try {
    const { resourceId, version } = req.body;
    if (!resourceId || !version) {
      return res.status(400).json({ error: 'Missing resourceId or version' });
    }
    const rolled = versionControl.rollback(resourceId, version);
    if (rolled) {
      res.json({ success: true, rolled });
    } else {
      res.status(404).json({ error: 'Version not found' });
    }
  } catch (error) {
    console.error('[Sync] Rollback error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

/**
 * 版本回滾端點
 */
router.post('/rollback', async (req, res) => {
  try {
    const { userId, resourceId, targetVersion } = req.body;
    
    if (!userId || !resourceId || !targetVersion) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    console.log(`[Sync] Rollback request: ${userId} -> ${resourceId} to version ${targetVersion}`);

    // 從版本歷史中查找目標版本
    const versionHistory: any = [];
    const targetVersionData = versionHistory.find((v: any) => v.version === targetVersion);

    if (!targetVersionData) {
      return res.status(404).json({ error: 'Target version not found' });
    }

    // 創建回滾消息
    const rollbackMessage: SyncMessage = {
      userId,
      deviceId: req.headers['x-device-id'] as string || 'unknown',
      type: targetVersionData.data.type || 'schedule',
      action: 'update',
      data: targetVersionData.data,
      version: targetVersion + 1,
      timestamp: Date.now(),
      conflictResolved: true,
      conflictReason: `Rolled back to version ${targetVersion}`,
    };

    // 廣播回滾事件到其他裝置
    syncManager.broadcast(rollbackMessage);

    // 保存到離線隊列
    offlineQueue.enqueue(rollbackMessage);

    res.json({
      success: true,
      message: `Rolled back to version ${targetVersion}`,
      data: rollbackMessage,
    });
  } catch (error) {
    console.error('[Sync] Rollback error:', error);
    res.status(500).json({ error: 'Rollback failed' });
  }
});

/**
 * 獲取編輯鎖定
 */
router.post('/lock/acquire', async (req, res) => {
  try {
    const { resourceId, userId, deviceId } = req.body;
    
    if (!resourceId || !userId || !deviceId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const lock = editLockManager.acquireLock(resourceId, userId, deviceId);

    if (!lock) {
      const existingLock = editLockManager.getLock(resourceId);
      return res.status(409).json({
        error: 'Resource is locked by another user',
        lockedBy: existingLock?.userId,
        lockedAt: existingLock?.lockedAt,
      });
    }

    res.json({ success: true, lock });
  } catch (error) {
    console.error('[EditLock] Acquire error:', error);
    res.status(500).json({ error: 'Failed to acquire lock' });
  }
});

/**
 * 續租編輯鎖定
 */
router.post('/lock/renew', async (req, res) => {
  try {
    const { resourceId, userId, deviceId } = req.body;
    
    if (!resourceId || !userId || !deviceId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const success = editLockManager.renewLock(resourceId, userId, deviceId);

    if (!success) {
      return res.status(409).json({ error: 'Lock renewal failed' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('[EditLock] Renew error:', error);
    res.status(500).json({ error: 'Failed to renew lock' });
  }
});

/**
 * 釋放編輯鎖定
 */
router.post('/lock/release', async (req, res) => {
  try {
    const { resourceId, userId, deviceId } = req.body;
    
    if (!resourceId || !userId || !deviceId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const success = editLockManager.releaseLock(resourceId, userId, deviceId);

    if (!success) {
      return res.status(409).json({ error: 'Lock release failed' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('[EditLock] Release error:', error);
    res.status(500).json({ error: 'Failed to release lock' });
  }
});

/**
 * 獲取鎖定信息
 */
router.get('/lock/:resourceId', async (req, res) => {
  try {
    const { resourceId } = req.params;
    const lock = editLockManager.getLock(resourceId);

    res.json({ lock });
  } catch (error) {
    console.error('[EditLock] Get error:', error);
    res.status(500).json({ error: 'Failed to get lock' });
  }
});
