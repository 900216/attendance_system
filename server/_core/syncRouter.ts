/**
 * 同步路由 - 處理 WebSocket 和 HTTP 輪詢請求
 */

import { Router, Request, Response } from 'express';
import { syncManager, offlineQueue, SyncMessage } from './sync';

const router = Router();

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
 * HTTP 發送端點 - 接收客戶端的同步消息
 */
router.post('/send', (req: Request, res: Response) => {
  try {
    const message: SyncMessage = req.body;

    if (!message.userId || !message.type || !message.action) {
      return res.status(400).json({ error: 'Invalid message format' });
    }

    // 廣播到其他裝置
    syncManager.broadcast(message);

    // 如果有離線客戶端，也保存到離線隊列
    offlineQueue.enqueue(message);

    res.json({ success: true });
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

export default router;
