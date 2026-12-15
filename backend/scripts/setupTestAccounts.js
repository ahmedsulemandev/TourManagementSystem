import 'dotenv/config';
import bcrypt from 'bcryptjs';
import db from '../config/db.js';
import { promptPassword } from './secureInput.js';

const testAccounts = [
  { label: 'Admin', email: 'admin.test@mountainmate.local', role: 'Admin' },
  { label: 'Staff', email: 'staff.test@mountainmate.local', role: 'Staff' }
];

const isLocalHost = (host) => {
  const normalized = String(host || '').trim().toLowerCase();
  return normalized === 'localhost' || normalized === '::1' || /^127(?:\.\d{1,3}){3}$/.test(normalized);
};

const findExistingAccounts = async (executor) => {
  const [rows] = await executor.execute(
    'SELECT Email FROM `User` WHERE Email IN (?, ?)',
    testAccounts.map(({ email }) => email)
  );
  return rows.map(({ Email }) => String(Email).toLowerCase());
};

const main = async () => {
  if (process.env.NODE_ENV?.toLowerCase() === 'production') {
    throw new Error('Refusing to create test accounts when NODE_ENV is production.');
  }
  if (!isLocalHost(process.env.DB_HOST) || String(process.env.DB_NAME).toLowerCase() !== 'tourdb_final') {
    throw new Error('Refusing to run: DB_HOST must be local and DB_NAME must be Tourdb_Final.');
  }

  const existing = await findExistingAccounts(db);
  if (existing.length) {
    throw new Error(`Test account already exists for: ${existing.join(', ')}. No records were changed.`);
  }

  const adminPassword = await promptPassword('Admin test account');
  const staffPassword = await promptPassword('Staff test account');
  if (adminPassword === staffPassword) {
    throw new Error('Use different passwords for the Admin and Staff test accounts.');
  }

  const [adminHash, staffHash] = await Promise.all([
    bcrypt.hash(adminPassword, 12),
    bcrypt.hash(staffPassword, 12)
  ]);

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const duplicates = await findExistingAccounts(connection);
    if (duplicates.length) {
      throw new Error(`Test account already exists for: ${duplicates.join(', ')}. No records were changed.`);
    }

    const [adminResult] = await connection.execute(
      'INSERT INTO `User` (Email, PasswordHash, Role, IsActive) VALUES (?, ?, ?, ?)',
      [testAccounts[0].email, adminHash, testAccounts[0].role, true]
    );

    const [staffUserResult] = await connection.execute(
      'INSERT INTO `User` (Email, PasswordHash, Role, IsActive) VALUES (?, ?, ?, ?)',
      [testAccounts[1].email, staffHash, testAccounts[1].role, true]
    );

    await connection.execute(
      'INSERT INTO Staff (UserID, StaffName, StaffPhone) VALUES (?, ?, ?)',
      [staffUserResult.insertId, 'MountainMate Test Staff', null]
    );

    await connection.commit();
    transactionStarted = false;
    return { adminCreated: adminResult.affectedRows === 1, staffCreated: staffUserResult.affectedRows === 1 };
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    if (error.code === 'ER_DUP_ENTRY') {
      throw new Error('A test account email was created concurrently. The transaction was rolled back; no partial accounts were created.');
    }
    if (error.message.startsWith('Test account already exists')) throw error;
    throw new Error('Account setup failed. The transaction was rolled back; no partial accounts were created. Check local database configuration and constraints.');
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      connection.release();
    }
  }
};

try {
  const result = await main();
  if (!result.adminCreated || !result.staffCreated) throw new Error('The database did not confirm both account inserts.');
  console.log('Created the dedicated Admin and Staff test accounts. Passwords and tokens were not displayed.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
