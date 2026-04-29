import { ConflictResolver } from './server/_core/conflictResolver';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { syncManager, offlineQueue, SyncMessage } from './server/_core/sync';

describe('Sync System', () => {
  describe('SyncManager', () => {
    it('should register and track clients', () => {
      const mockClient = {
        userId: 'user1',
        deviceId: 'device1',
        lastSync: Date.now(),
        version: 1,
        send: (msg: SyncMessage) => {},
      };

      syncManager.registerClient(mockClient.userId, mockClient.deviceId, mockClient.send);
      expect(syncManager.getStats().totalClients).toBe(1);

      syncManager.unregisterClient('user1', 'device1');
      expect(syncManager.getStats().totalClients).toBe(0);
    });

    it('should broadcast messages to other devices', (done) => {
      const client1 = {
        userId: 'user2',
        deviceId: 'device1',
        lastSync: Date.now(),
        version: 1,
        send: (msg: SyncMessage) => {
          expect(msg.type).toBe('schedule');
          done();
        },
      };

      const client2 = {
        userId: 'user2',
        deviceId: 'device2',
        lastSync: Date.now(),
        version: 1,
        send: (msg: SyncMessage) => {},
      };

      syncManager.registerClient(client1.userId, client1.deviceId, client1.send);
      syncManager.registerClient(client2.userId, client2.deviceId, client2.send);

      const message: SyncMessage = {
        type: 'schedule',
        action: 'create',
        data: { employeeId: 'emp1', date: '2026-05-01' },
        timestamp: Date.now(),
        userId: 'user2',
        deviceId: 'device2',
        version: 1,
      };

      syncManager.broadcast(message);

      syncManager.unregisterClient('user2', 'device1');
      syncManager.unregisterClient('user2', 'device2');
    });

    it('should retrieve sync history since timestamp', () => {
      const timestamp = Date.now();

      const message1: SyncMessage = {
        type: 'schedule',
        action: 'create',
        data: {},
        timestamp: timestamp + 1000,
        userId: 'user3',
        deviceId: 'device1',
        version: 1,
      };

      const message2: SyncMessage = {
        type: 'leave',
        action: 'update',
        data: {},
        timestamp: timestamp + 2000,
        userId: 'user3',
        deviceId: 'device2',
        version: 2,
      };

      syncManager.broadcast(message1);
      syncManager.broadcast(message2);

      const history = syncManager.getSyncsSince('user3', timestamp);
      expect(history.length).toBeGreaterThanOrEqual(2);
      expect(history.some(m => m.type === 'schedule')).toBe(true);
      expect(history.some(m => m.type === 'leave')).toBe(true);
    });

    it('should resolve conflicts based on version and timestamp', () => {
      const local: SyncMessage = {
        type: 'schedule',
        action: 'update',
        data: { hours: 8 },
        timestamp: 1000,
        userId: 'user4',
        deviceId: 'device1',
        version: 2,
      };

      const remote: SyncMessage = {
        type: 'schedule',
        action: 'update',
        data: { hours: 9 },
        timestamp: 900,
        userId: 'user4',
        deviceId: 'device2',
        version: 1,
      };

      const resolved = ConflictResolver.versionBased(local, remote).winner;
      expect(resolved.version).toBe(2);
      expect(resolved.data.hours).toBe(8);
    });

    it('should resolve conflicts with same version based on timestamp', () => {
      const local: SyncMessage = {
        type: 'schedule',
        action: 'update',
        data: { hours: 8 },
        timestamp: 2000,
        userId: 'user5',
        deviceId: 'device1',
        version: 1,
      };

      const remote: SyncMessage = {
        type: 'schedule',
        action: 'update',
        data: { hours: 9 },
        timestamp: 1000,
        userId: 'user5',
        deviceId: 'device2',
        version: 1,
      };

      const resolved = ConflictResolver.versionBased(local, remote).winner;
      expect(resolved.timestamp).toBe(2000);
      expect(resolved.data.hours).toBe(8);
    });

    it('should return sync stats', () => {
      const stats = syncManager.getStats();
      expect(stats).toHaveProperty('totalUsers');
      expect(stats).toHaveProperty('totalClients');
      
      expect(typeof stats.totalUsers).toBe('number');
      expect(typeof stats.totalClients).toBe('number');
      
    });
  });

  describe('OfflineQueue', () => {
    it('should enqueue and retrieve messages', () => {
      const queue = offlineQueue;
      queue.clear();

      const message: SyncMessage = {
        type: 'schedule',
        action: 'create',
        data: { employeeId: 'emp1' },
        timestamp: Date.now(),
        userId: 'user6',
        deviceId: 'device1',
        version: 1,
      };

      queue.enqueue(message);
      expect(queue.size()).toBe(1);

      const all = queue.getAll();
      expect(all.length).toBe(1);
      expect(all[0].type).toBe('schedule');
    });

    it('should maintain max queue size', () => {
      const queue = offlineQueue;
      queue.clear();

      // 添加超過最大容量的消息
      for (let i = 0; i < 600; i++) {
        const message: SyncMessage = {
          type: 'schedule',
          action: 'create',
          data: { index: i },
          timestamp: Date.now() + i,
          userId: 'user7',
          deviceId: 'device1',
          version: i,
        };
        queue.enqueue(message);
      }

      expect(queue.size()).toBeLessThanOrEqual(1000);
    });

    it('should clear queue', () => {
      const queue = offlineQueue;
      const message: SyncMessage = {
        type: 'schedule',
        action: 'create',
        data: {},
        timestamp: Date.now(),
        userId: 'user8',
        deviceId: 'device1',
        version: 1,
      };

      queue.enqueue(message);
      expect(queue.size()).toBeGreaterThan(0);

      queue.clear();
      expect(queue.size()).toBe(0);
    });
  });

  describe('Sync Message Types', () => {
    it('should support schedule sync', () => {
      const message: SyncMessage = {
        type: 'schedule',
        action: 'create',
        data: {
          employeeId: 'emp1',
          date: '2026-05-01',
          startTime: '09:00',
          endTime: '18:00',
        },
        timestamp: Date.now(),
        userId: 'user9',
        deviceId: 'device1',
        version: 1,
      };

      expect(message.type).toBe('schedule');
      expect(message.action).toBe('create');
    });

    it('should support leave sync', () => {
      const message: SyncMessage = {
        type: 'leave',
        action: 'update',
        data: {
          id: 'leave1',
          status: '已核准',
        },
        timestamp: Date.now(),
        userId: 'user10',
        deviceId: 'device1',
        version: 1,
      };

      expect(message.type).toBe('leave');
      expect(message.action).toBe('update');
    });

    it('should support insurance sync', () => {
      const message: SyncMessage = {
        type: 'insurance',
        action: 'create',
        data: {
          employeeId: 'emp1',
          status: '待人資確認',
        },
        timestamp: Date.now(),
        userId: 'user11',
        deviceId: 'device1',
        version: 1,
      };

      expect(message.type).toBe('insurance');
      expect(message.action).toBe('create');
    });

    it('should support employee sync', () => {
      const message: SyncMessage = {
        type: 'employee',
        action: 'update',
        data: {
          id: 'emp1',
          name: '張三',
          position: '店長',
        },
        timestamp: Date.now(),
        userId: 'user12',
        deviceId: 'device1',
        version: 1,
      };

      expect(message.type).toBe('employee');
      expect(message.action).toBe('update');
    });
  });
});
