
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const databasePort = process.env.DB_PORT === undefined || process.env.DB_PORT === ''
  ? 3306
  : Number(process.env.DB_PORT);
if (!Number.isInteger(databasePort) || databasePort < 1 || databasePort > 65535) {
  throw new Error('DB_PORT must be an integer from 1 to 65535.');
}

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: databasePort,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  // Railway's private network uses an encrypted WireGuard tunnel. Allow the
  // MySQL 9 caching_sha2_password key exchange only for that private hostname.
  allowPublicKeyRetrieval: String(process.env.DB_HOST || '').endsWith('.railway.internal'),
  waitForConnections: true,
  connectionLimit: 10
});

export default db;

