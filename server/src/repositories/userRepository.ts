import { query } from '../db/pool.js';

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export function toPublicUser(row: Pick<UserRecord, 'id' | 'name' | 'email' | 'created_at'>): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function findUserByEmail(normalizedEmail: string): Promise<UserRecord | null> {
  const result = await query<UserRecord>(
    `SELECT id, name, email, password_hash, created_at, updated_at
     FROM users
     WHERE LOWER(email) = LOWER($1)
     LIMIT 1`,
    [normalizedEmail]
  );
  return result.rows[0] ?? null;
}

export async function findUserById(userId: number): Promise<UserRecord | null> {
  const result = await query<UserRecord>(
    `SELECT id, name, email, password_hash, created_at, updated_at
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [userId]
  );
  return result.rows[0] ?? null;
}

export async function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): Promise<UserRecord> {
  const result = await query<UserRecord>(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, password_hash, created_at, updated_at`,
    [input.name, input.email, input.passwordHash]
  );
  return result.rows[0];
}

export async function updateUserPassword(
  userId: number,
  passwordHash: string
): Promise<void> {
  await query(
    `UPDATE users
     SET password_hash = $1,
         updated_at = NOW()
     WHERE id = $2`,
    [passwordHash, userId]
  );
}
