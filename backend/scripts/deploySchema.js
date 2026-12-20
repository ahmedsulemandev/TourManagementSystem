import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const required = ['DB_HOST', 'DB_USER', 'DB_NAME'];
for (const key of required) {
  if (!process.env[key]) throw new Error(`${key} must be configured before initializing the deployment schema.`);
}

const port = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('DB_PORT must be an integer from 1 to 65535.');

const schemaPath = new URL('../sql/deploy-schema.sql', import.meta.url);
const schema = await readFile(fileURLToPath(schemaPath), 'utf8');
const statements = schema
  .split(';')
  .map((statement) => statement.replace(/^\s*--[^\n]*(?:\n|$)/gm, '').trim())
  .filter(Boolean);

if (statements.length !== 17 || statements.some((statement) => !/^CREATE TABLE IF NOT EXISTS\b/i.test(statement))) {
  throw new Error('Deployment schema must contain exactly 17 create-only table statements.');
}

let connection;
try {
  connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    allowPublicKeyRetrieval: String(process.env.DB_HOST || '').endsWith('.railway.internal'),
    connectTimeout: 15000
  });

  for (const statement of statements) await connection.execute(statement);
  console.log('Deployment schema is present (17 tables). No rows were inserted or changed.');
} catch (error) {
  console.error(`Deployment schema initialization failed (${error.code || error.name || 'database error'}).`);
  process.exitCode = 1;
} finally {
  if (connection) await connection.end().catch(() => {});
}

