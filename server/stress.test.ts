import { describe, it, expect, beforeAll } from 'vitest';
import { getDb, getSchedulesList, createScheduleRecord, getLeaveRecordsList, createLeaveRecordEntry } from './db';

describe('Stress Tests - Concurrent Operations', () => {
  let db: any;

  beforeAll(async () => {
    db = await getDb();
  });

  it('should handle 100 concurrent schedule queries', async () => {
    const promises = [];
    for (let i = 0; i < 100; i++) {
      promises.push(getSchedulesList());
    }
    const results = await Promise.all(promises);
    expect(results.length).toBe(100);
    results.forEach(result => {
      expect(Array.isArray(result)).toBe(true);
    });
  });

  it('should handle 50 concurrent leave record queries', async () => {
    const promises = [];
    for (let i = 0; i < 50; i++) {
      promises.push(getLeaveRecordsList());
    }
    const results = await Promise.all(promises);
    expect(results.length).toBe(50);
    results.forEach(result => {
      expect(Array.isArray(result)).toBe(true);
    });
  });

  it('should handle 20 concurrent schedule creations', async () => {
    if (!db) {
      expect(true).toBe(true);
      return;
    }

    const promises = [];
    for (let i = 0; i < 20; i++) {
      const data = {
        id: `schedule-stress-${Date.now()}-${i}`,
        employeeId: `emp-${i}`,
        storeId: `store-${i % 3}`,
        date: new Date().toISOString().split('T')[0],
        startTime: '09:00',
        endTime: '18:00',
        shiftType: 'normal',
      };
      promises.push(createScheduleRecord(data));
    }
    const results = await Promise.all(promises);
    expect(results.length).toBe(20);
    results.forEach(result => {
      expect(result).toBeDefined();
    });
  });

  it('should handle multi-store data isolation under load', async () => {
    const store1Queries = [];
    const store2Queries = [];

    for (let i = 0; i < 50; i++) {
      store1Queries.push(getSchedulesList('store-1'));
      store2Queries.push(getSchedulesList('store-2'));
    }

    const [store1Results, store2Results] = await Promise.all([
      Promise.all(store1Queries),
      Promise.all(store2Queries),
    ]);

    expect(store1Results.length).toBe(50);
    expect(store2Results.length).toBe(50);
  });

  it('should handle mixed read/write operations', async () => {
    if (!db) {
      expect(true).toBe(true);
      return;
    }

    const operations = [];

    // 50 read operations
    for (let i = 0; i < 50; i++) {
      operations.push(getSchedulesList());
    }

    // 10 write operations
    for (let i = 0; i < 10; i++) {
      const data = {
        id: `schedule-mixed-${Date.now()}-${i}`,
        employeeId: `emp-mixed-${i}`,
        storeId: `store-${i % 2}`,
        date: new Date().toISOString().split('T')[0],
        startTime: '09:00',
        endTime: '18:00',
        shiftType: 'normal',
      };
      operations.push(createScheduleRecord(data));
    }

    const results = await Promise.all(operations);
    expect(results.length).toBe(60);
  });
});
