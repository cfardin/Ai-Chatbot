import mysql from "mysql2";

type MySqlPool = ReturnType<mysql.Pool["promise"]>;

let pool: MySqlPool | null = null;

const requiredEnvVars = [
  "MYSQL_HOST",
  "MYSQL_USER",
  "MYSQL_DATABASE",
] as const;

function escapeIdentifier(identifier: string) {
  return `\`${identifier.replace(/`/g, "``")}\``;
}

async function ensureDatabaseExists() {
  const missingEnvVar = requiredEnvVars.find((key) => !process.env[key]);
  if (missingEnvVar) {
    throw new Error(`Missing required environment variable: ${missingEnvVar}`);
  }

  const connection = mysql
    .createConnection({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
    })
    .promise();

  try {
    const databaseName = escapeIdentifier(process.env.MYSQL_DATABASE as string);
    await connection.execute(
      `CREATE DATABASE IF NOT EXISTS ${databaseName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await connection.end();
  }
}

function getPool() {
  if (!pool) {
    const missingEnvVar = requiredEnvVars.find((key) => !process.env[key]);
    if (missingEnvVar) {
      throw new Error(`Missing required environment variable: ${missingEnvVar}`);
    }

    pool = mysql
      .createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      })
      .promise();
  }

  return pool;
}

//  password: process.env.MYSQL_PASSWORD,

async function initializeSchema() {
  const databasePool = getPool();

  await databasePool.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await databasePool.execute(`
    CREATE TABLE IF NOT EXISTS chats (
      id VARCHAR(36) NOT NULL PRIMARY KEY,
      user_id INT NOT NULL,
      role VARCHAR(32) NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_chats_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
    )
  `);
}

async function connectToDatabase() {
  try {
    await ensureDatabaseExists();
    const databasePool = getPool();
    const connection = await databasePool.getConnection();
    connection.release();
    await initializeSchema();
  } catch (error) {
    console.log(error);
    throw new Error("Could not Connect To MySQL");
  }
}

async function disconnectFromDatabase() {
  try {
    if (pool) {
      await pool.end();
      pool = null;
    }
  } catch (error) {
    console.log(error);
    throw new Error("Could not Disconnect From MySQL");
  }
}

export { connectToDatabase, disconnectFromDatabase, getPool };
