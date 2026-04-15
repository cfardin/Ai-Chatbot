import { randomUUID } from "crypto";
import { ResultSetHeader, RowDataPacket } from "mysql2";
import { getPool } from "../db/connection.js";
import { ChatMessage, PublicUser, UserRecord } from "../types/user.js";

interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  password: string;
}

interface ChatRow extends RowDataPacket {
  id: string;
  role: ChatMessage["role"];
  content: string;
}

function mapUserRow(row: UserRow, chats: ChatMessage[]): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    password: row.password,
    chats,
  };
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

export async function findAllUsers(): Promise<PublicUser[]> {
  const pool = getPool();
  const [rows] = await pool.query<UserRow[]>(
    "SELECT id, name, email, password FROM users ORDER BY id ASC"
  );

  return rows.map((row) =>
    toPublicUser({
      id: row.id,
      name: row.name,
      email: row.email,
      password: row.password,
      chats: [],
    })
  );
}

export async function findUserByEmail(
  email: string
): Promise<UserRecord | null> {
  const pool = getPool();
  const [rows] = await pool.query<UserRow[]>(
    "SELECT id, name, email, password FROM users WHERE email = ? LIMIT 1",
    [email]
  );

  if (rows.length === 0) {
    return null;
  }

  const chats = await findChatsByUserId(rows[0].id);
  return mapUserRow(rows[0], chats);
}

export async function findUserById(id: number): Promise<UserRecord | null> {
  const pool = getPool();
  const [rows] = await pool.query<UserRow[]>(
    "SELECT id, name, email, password FROM users WHERE id = ? LIMIT 1",
    [id]
  );

  if (rows.length === 0) {
    return null;
  }

  const chats = await findChatsByUserId(rows[0].id);
  return mapUserRow(rows[0], chats);
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<UserRecord> {
  const pool = getPool();
  const [result] = await pool.execute<ResultSetHeader>(
    "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
    [input.name, input.email, input.password]
  );

  const user = await findUserById(result.insertId);
  if (!user) {
    throw new Error("User creation failed");
  }

  return user;
}

export async function findChatsByUserId(userId: number): Promise<ChatMessage[]> {
  const pool = getPool();
  const [rows] = await pool.query<ChatRow[]>(
    "SELECT id, role, content FROM chats WHERE user_id = ? ORDER BY created_at ASC, id ASC",
    [userId]
  );

  return rows.map((row) => ({
    id: row.id,
    role: row.role,
    content: row.content,
  }));
}

export async function appendChats(
  userId: number,
  chats: Array<Pick<ChatMessage, "role" | "content">>
): Promise<ChatMessage[]> {
  if (chats.length === 0) {
    return findChatsByUserId(userId);
  }

  const pool = getPool();
  const values = chats.flatMap((chat) => [
    randomUUID(),
    userId,
    chat.role,
    chat.content,
  ]);
  const placeholders = chats.map(() => "(?, ?, ?, ?)").join(", ");

  await pool.execute(
    `INSERT INTO chats (id, user_id, role, content) VALUES ${placeholders}`,
    values
  );

  return findChatsByUserId(userId);
}

export async function deleteChatsByUserId(userId: number): Promise<void> {
  const pool = getPool();
  await pool.execute("DELETE FROM chats WHERE user_id = ?", [userId]);
}

export function serializeUser(user: UserRecord): PublicUser {
  return toPublicUser(user);
}
