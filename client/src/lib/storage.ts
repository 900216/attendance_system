/**
 * 本地存儲管理工具
 * 使用 IndexedDB 存儲大量結構化數據，LocalStorage 存儲簡單狀態
 */

// ============ LocalStorage 操作 ============

export const localStorage_util = {
  setUser: (user: any) => {
    localStorage.setItem('user', JSON.stringify(user));
  },
  getUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
  clearUser: () => {
    localStorage.removeItem('user');
  },
  setPreferences: (prefs: any) => {
    localStorage.setItem('preferences', JSON.stringify(prefs));
  },
  getPreferences: () => {
    const prefs = localStorage.getItem('preferences');
    return prefs ? JSON.parse(prefs) : {};
  },
};

// ============ IndexedDB 操作 ============

const DB_NAME = 'AttendanceSystem';
const DB_VERSION = 1;

interface Employee {
  id: string;
  name: string;
  position: string;
  department: string;
  hourlyRate: number;
  joinDate: string;
  status: 'active' | 'inactive';
}

interface Schedule {
  id: string;
  employeeId: string;
  date: string;
  startTime: string;
  endTime: string;
  shiftType: string;
  hours: number;
}

interface Attendance {
  id: string;
  employeeId: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  status: 'present' | 'absent' | 'late' | 'early_leave';
  notes?: string;
}

interface CostEstimate {
  id: string;
  date: string;
  employeeId: string;
  hours: number;
  hourlyRate: number;
  totalCost: number;
}

let db: IDBDatabase | null = null;

export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;

      // 創建員工表
      if (!database.objectStoreNames.contains('employees')) {
        const employeeStore = database.createObjectStore('employees', { keyPath: 'id' });
        employeeStore.createIndex('name', 'name', { unique: false });
        employeeStore.createIndex('department', 'department', { unique: false });
      }

      // 創建排班表
      if (!database.objectStoreNames.contains('schedules')) {
        const scheduleStore = database.createObjectStore('schedules', { keyPath: 'id' });
        scheduleStore.createIndex('employeeId', 'employeeId', { unique: false });
        scheduleStore.createIndex('date', 'date', { unique: false });
      }

      // 創建出勤表
      if (!database.objectStoreNames.contains('attendance')) {
        const attendanceStore = database.createObjectStore('attendance', { keyPath: 'id' });
        attendanceStore.createIndex('employeeId', 'employeeId', { unique: false });
        attendanceStore.createIndex('date', 'date', { unique: false });
      }

      // 創建費用表
      if (!database.objectStoreNames.contains('costEstimates')) {
        const costStore = database.createObjectStore('costEstimates', { keyPath: 'id' });
        costStore.createIndex('employeeId', 'employeeId', { unique: false });
        costStore.createIndex('date', 'date', { unique: false });
      }
    };
  });
};

// ============ 員工管理 ============

export const employeeDB = {
  add: async (employee: Employee) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['employees'], 'readwrite');
      const store = transaction.objectStore('employees');
      const request = store.add(employee);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  update: async (employee: Employee) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['employees'], 'readwrite');
      const store = transaction.objectStore('employees');
      const request = store.put(employee);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  delete: async (id: string) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['employees'], 'readwrite');
      const store = transaction.objectStore('employees');
      const request = store.delete(id);
      request.onsuccess = () => resolve(null);
      request.onerror = () => reject(request.error);
    });
  },

  getById: async (id: string) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['employees'], 'readonly');
      const store = transaction.objectStore('employees');
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  getAll: async () => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['employees'], 'readonly');
      const store = transaction.objectStore('employees');
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },
};

// ============ 排班管理 ============

export const scheduleDB = {
  add: async (schedule: Schedule) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['schedules'], 'readwrite');
      const store = transaction.objectStore('schedules');
      const request = store.add(schedule);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  update: async (schedule: Schedule) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['schedules'], 'readwrite');
      const store = transaction.objectStore('schedules');
      const request = store.put(schedule);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  delete: async (id: string) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['schedules'], 'readwrite');
      const store = transaction.objectStore('schedules');
      const request = store.delete(id);
      request.onsuccess = () => resolve(null);
      request.onerror = () => reject(request.error);
    });
  },

  getByEmployeeAndDate: async (employeeId: string, date: string) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['schedules'], 'readonly');
      const store = transaction.objectStore('schedules');
      const index = store.index('employeeId');
      const request = index.getAll(employeeId);
      request.onsuccess = () => {
        const results = request.result.filter((s) => s.date === date);
        resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  },

  getByDateRange: async (startDate: string, endDate: string) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['schedules'], 'readonly');
      const store = transaction.objectStore('schedules');
      const request = store.getAll();
      request.onsuccess = () => {
        const results = request.result.filter(
          (s) => s.date >= startDate && s.date <= endDate
        );
        resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  },
};

// ============ 出勤管理 ============

export const attendanceDB = {
  add: async (record: Attendance) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['attendance'], 'readwrite');
      const store = transaction.objectStore('attendance');
      const request = store.add(record);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  update: async (record: Attendance) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['attendance'], 'readwrite');
      const store = transaction.objectStore('attendance');
      const request = store.put(record);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  getByEmployeeAndDate: async (employeeId: string, date: string) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['attendance'], 'readonly');
      const store = transaction.objectStore('attendance');
      const index = store.index('employeeId');
      const request = index.getAll(employeeId);
      request.onsuccess = () => {
        const results = request.result.filter((a) => a.date === date);
        resolve(results[0] || null);
      };
      request.onerror = () => reject(request.error);
    });
  },

  getByDateRange: async (startDate: string, endDate: string) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['attendance'], 'readonly');
      const store = transaction.objectStore('attendance');
      const request = store.getAll();
      request.onsuccess = () => {
        const results = request.result.filter(
          (a) => a.date >= startDate && a.date <= endDate
        );
        resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  },
};

// ============ 費用管理 ============

export const costDB = {
  add: async (estimate: CostEstimate) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['costEstimates'], 'readwrite');
      const store = transaction.objectStore('costEstimates');
      const request = store.add(estimate);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  getByDateRange: async (startDate: string, endDate: string) => {
    if (!db) await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db!.transaction(['costEstimates'], 'readonly');
      const store = transaction.objectStore('costEstimates');
      const request = store.getAll();
      request.onsuccess = () => {
        const results = request.result.filter(
          (c) => c.date >= startDate && c.date <= endDate
        );
        resolve(results);
      };
      request.onerror = () => reject(request.error);
    });
  },
};

// ============ 數據導入導出 ============

export const dataExport = {
  exportAll: async () => {
    if (!db) await initDB();
    const employees = await employeeDB.getAll();
    const schedules = await scheduleDB.getByDateRange('2000-01-01', '2099-12-31');
    const attendance = await attendanceDB.getByDateRange('2000-01-01', '2099-12-31');
    const costs = await costDB.getByDateRange('2000-01-01', '2099-12-31');

    return {
      employees,
      schedules,
      attendance,
      costs,
      exportDate: new Date().toISOString(),
    };
  },

  importAll: async (data: any) => {
    if (!db) await initDB();

    // 清空現有數據
    const transaction = db!.transaction(
      ['employees', 'schedules', 'attendance', 'costEstimates'],
      'readwrite'
    );
    transaction.objectStore('employees').clear();
    transaction.objectStore('schedules').clear();
    transaction.objectStore('attendance').clear();
    transaction.objectStore('costEstimates').clear();

    // 導入新數據
    if (data.employees) {
      for (const emp of data.employees) {
        await employeeDB.add(emp);
      }
    }
    if (data.schedules) {
      for (const sch of data.schedules) {
        await scheduleDB.add(sch);
      }
    }
    if (data.attendance) {
      for (const att of data.attendance) {
        await attendanceDB.add(att);
      }
    }
    if (data.costs) {
      for (const cost of data.costs) {
        await costDB.add(cost);
      }
    }
  },
};
