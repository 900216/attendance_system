import { hash, verify } from 'argon2';
import { getDb } from './db';
import { localAccounts } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

export async function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export async function verifyPassword(password: string, hashValue: string): Promise<boolean> {
  try {
    return await verify(hashValue, password);
  } catch {
    return false;
  }
}

export async function createLocalAccount(
  username: string,
  password: string,
  email: string,
  role: 'admin' | 'manager' | 'staff' = 'staff',
  storeId?: string
) {
  const passwordHash = await hashPassword(password);
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(localAccounts).values({
    username,
    passwordHash,
    email,
    role,
    storeId: storeId || null,
    isActive: true,
  });
  
  return result;
}

export async function loginLocalAccount(username: string, password: string) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.select().from(localAccounts).where(eq(localAccounts.username, username)).limit(1);
  const account = result.length > 0 ? result[0] : null;
  
  if (!account) {
    throw new Error('Invalid username or password');
  }
  
  if (!account.isActive) {
    throw new Error('Account is inactive');
  }
  
  const isPasswordValid = await verifyPassword(password, account.passwordHash);
  if (!isPasswordValid) {
    throw new Error('Invalid username or password');
  }
  
  // Update last login
  const db2 = await getDb();
  if (db2) {
    await db2.update(localAccounts)
      .set({ lastLogin: new Date() })
      .where(eq(localAccounts.id, account.id));
  }
  
  return account;
}

export async function getLocalAccountById(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.select().from(localAccounts).where(eq(localAccounts.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}
