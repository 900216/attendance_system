import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb } from './db';
import { 
  createAnnouncement, 
  updateAnnouncement, 
  deleteAnnouncement, 
  getAnnouncementById,
  getAnnouncementsList 
} from './db';

describe('Announcement API', () => {
  let testAnnouncementId: string;
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  beforeAll(async () => {
    const db = await getDb();
    if (!db) {
      throw new Error('Database not available');
    }
  });

  describe('createAnnouncement', () => {
    it('should create a new announcement', async () => {
      const result = await createAnnouncement({
        title: '測試公告',
        content: '這是一個測試公告',
        type: '一般公告',
        publishedAt: new Date().toISOString().split('T')[0],
        expiresAt: tomorrow.toISOString().split('T')[0],
        isActive: true,
        storeId: null,
        createdBy: 'test_user',
      });

      expect(result).toBeDefined();
      expect(result.title).toBe('測試公告');
      expect(result.content).toBe('這是一個測試公告');
      expect(result.isActive).toBe(true);
      
      testAnnouncementId = result.id;
    });

    it('should create an announcement with storeId', async () => {
      const result = await createAnnouncement({
        title: '分店公告',
        content: '這是分店特定的公告',
        type: '一般公告',
        publishedAt: new Date().toISOString().split('T')[0],
        expiresAt: null,
        isActive: true,
        storeId: 'store_001',
        createdBy: 'test_user',
      });

      expect(result).toBeDefined();
      expect(result.storeId).toBe('store_001');
    });
  });

  describe('getAnnouncementById', () => {
    it('should retrieve an announcement by id', async () => {
      const result = await getAnnouncementById(testAnnouncementId);
      
      expect(result).toBeDefined();
      expect(result?.id).toBe(testAnnouncementId);
      expect(result?.title).toBe('測試公告');
    });

    it('should return null for non-existent announcement', async () => {
      const result = await getAnnouncementById('non_existent_id');
      expect(result).toBeNull();
    });
  });

  describe('updateAnnouncement', () => {
    it('should update an announcement', async () => {
      const result = await updateAnnouncement(testAnnouncementId, {
        title: '更新的公告標題',
        content: '更新的內容',
      });

      expect(result).toBeDefined();
      expect(result.title).toBe('更新的公告標題');
      expect(result.content).toBe('更新的內容');
    });

    it('should update isActive status', async () => {
      const result = await updateAnnouncement(testAnnouncementId, {
        isActive: false,
      });

      expect(result.isActive).toBe(false);
    });
  });

  describe('getAnnouncementsList', () => {
    it('should list active announcements', async () => {
      // 創建一個活躍的公告
      const activeAnnouncement = await createAnnouncement({
        title: '活躍公告',
        content: '這是一個活躍的公告',
        type: '一般公告',
        publishedAt: yesterday.toISOString().split('T')[0],
        expiresAt: tomorrow.toISOString().split('T')[0],
        isActive: true,
        storeId: null,
        createdBy: 'test_user',
      });

      const results = await getAnnouncementsList();
      
      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
      
      // 檢查是否包含活躍公告
      const foundActive = results.some(a => a.id === activeAnnouncement.id);
      expect(foundActive).toBe(true);
    });

    it('should filter announcements by store', async () => {
      const results = await getAnnouncementsList('store_001');
      
      expect(results).toBeDefined();
      expect(Array.isArray(results)).toBe(true);
    });

    it('should exclude expired announcements', async () => {
      // 創建一個已過期的公告
      const expiredAnnouncement = await createAnnouncement({
        title: '過期公告',
        content: '這是一個已過期的公告',
        type: '一般公告',
        publishedAt: yesterday.toISOString().split('T')[0],
        expiresAt: yesterday.toISOString().split('T')[0],
        isActive: true,
        storeId: null,
        createdBy: 'test_user',
      });

      const results = await getAnnouncementsList();
      
      // 檢查是否不包含過期公告
      const foundExpired = results.some(a => a.id === expiredAnnouncement.id);
      expect(foundExpired).toBe(false);
    });

    it('should exclude not-yet-published announcements', async () => {
      // 創建一個未發布的公告
      const futureAnnouncement = await createAnnouncement({
        title: '未來公告',
        content: '這是一個未來的公告',
        type: '一般公告',
        publishedAt: tomorrow.toISOString().split('T')[0],
        expiresAt: new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        isActive: true,
        storeId: null,
        createdBy: 'test_user',
      });

      const results = await getAnnouncementsList();
      
      // 檢查是否不包含未發布公告
      const foundFuture = results.some(a => a.id === futureAnnouncement.id);
      expect(foundFuture).toBe(false);
    });
  });

  describe('deleteAnnouncement', () => {
    it('should delete an announcement', async () => {
      // 先創建一個公告用於刪除
      const toDelete = await createAnnouncement({
        title: '待刪除公告',
        content: '這是一個待刪除的公告',
        type: '一般公告',
        publishedAt: new Date().toISOString().split('T')[0],
        expiresAt: tomorrow.toISOString().split('T')[0],
        isActive: true,
        storeId: null,
        createdBy: 'test_user',
      });

      await deleteAnnouncement(toDelete.id);
      
      const result = await getAnnouncementById(toDelete.id);
      expect(result).toBeNull();
    });
  });

  describe('Announcement Date Filtering', () => {
    it('should include announcements with null expiresAt', async () => {
      const permanentAnnouncement = await createAnnouncement({
        title: '永久公告',
        content: '這是一個永久公告',
        type: '一般公告',
        publishedAt: yesterday.toISOString().split('T')[0],
        expiresAt: null,
        isActive: true,
        storeId: null,
        createdBy: 'test_user',
      });

      const results = await getAnnouncementsList();
      
      const found = results.some(a => a.id === permanentAnnouncement.id);
      expect(found).toBe(true);
    });
  });
});


describe('Announcement Permission Control', () => {
  describe('Admin-only operations', () => {
    it('should allow admin to create announcement', async () => {
      const result = await createAnnouncement({
        title: '管理員公告',
        content: '這是管理員創建的公告',
        type: '緊急公告',
        priority: '高',
        publishedAt: new Date().toISOString().split('T')[0],
        expiresAt: undefined,
        isActive: true,
        storeId: null,
        createdBy: 'admin_user',
      });

      expect(result).toBeDefined();
      expect(result.title).toBe('管理員公告');
      expect(result.createdBy).toBe('admin_user');
    });

    it('should track announcement creator information', async () => {
      const result = await createAnnouncement({
        title: '帶創建者信息的公告',
        content: '測試創建者信息',
        type: '一般公告',
        publishedAt: new Date().toISOString().split('T')[0],
        expiresAt: undefined,
        isActive: true,
        storeId: null,
        createdBy: 'test_creator',
      });

      expect(result.createdBy).toBe('test_creator');
      expect(result.createdAt).toBeDefined();
      expect(result.updatedAt).toBeDefined();
    });

    it('should update announcement and track modification time', async () => {
      const original = await createAnnouncement({
        title: '原始公告',
        content: '原始內容',
        type: '一般公告',
        publishedAt: new Date().toISOString().split('T')[0],
        expiresAt: undefined,
        isActive: true,
        storeId: null,
        createdBy: 'test_user',
      });

      // 等待一小段時間確保時間戳不同
      await new Promise(resolve => setTimeout(resolve, 100));

      const updated = await updateAnnouncement(original.id, {
        title: '更新的公告',
        content: '更新的內容',
      });

      expect(updated.title).toBe('更新的公告');
      expect(updated.createdBy).toBe('test_user'); // 創建者不變
      expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(original.updatedAt.getTime());
    });

    it('should support announcement priority levels', async () => {
      const priorities = ['高', '中', '低'] as const;
      
      for (const priority of priorities) {
        const result = await createAnnouncement({
          title: `優先級${priority}公告`,
          content: `這是優先級${priority}的公告`,
          type: '一般公告',
          priority,
          publishedAt: new Date().toISOString().split('T')[0],
          expiresAt: undefined,
          isActive: true,
          storeId: null,
          createdBy: 'test_user',
        });

        expect(result.priority).toBe(priority);
      }
    });

    it('should support announcement types', async () => {
      const types = ['緊急公告', '一般公告', '維護通知'] as const;
      
      for (const type of types) {
        const result = await createAnnouncement({
          title: `${type}標題`,
          content: `這是${type}`,
          type,
          publishedAt: new Date().toISOString().split('T')[0],
          expiresAt: undefined,
          isActive: true,
          storeId: null,
          createdBy: 'test_user',
        });

        expect(result.type).toBe(type);
      }
    });
  });
});
