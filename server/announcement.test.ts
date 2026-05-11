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
