import bcrypt from 'bcryptjs';
import db from '../config/db.js';
import { createAccessToken, publicUser } from '../utils/auth.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const cleanString = (value) => typeof value === 'string' ? value.trim() : '';
const passwordByteLength = (password) => Buffer.byteLength(password, 'utf8');

export const isDuplicateEmailError = (error) => {
  if (error?.code !== 'ER_DUP_ENTRY') return false;
  const message = error.sqlMessage || error.message || '';
  const keyMatch = message.match(/for key\s+['`](.+?)['`]/i);
  if (!keyMatch) return false;
  const keyName = keyMatch[1].split('.').at(-1).replaceAll('`', '').toLowerCase();
  return keyName === 'email' || keyName === 'email_unique';
};

const sendSession = (res, user, status = 200) => res.status(status).json({
  success: true,
  token: createAccessToken({ userId: user.UserID, role: user.Role }),
  user: publicUser(user)
});

export const registerCustomer = async (req, res, next) => {
  const name = cleanString(req.body?.name);
  const phone = cleanString(req.body?.phone);
  const city = cleanString(req.body?.city);
  const email = cleanString(req.body?.email).toLowerCase();
  const password = req.body?.password;

  if (!name || name.length > 50 || !emailPattern.test(email) || email.length > 60 ||
      typeof password !== 'string' || [...password].length < 8 || passwordByteLength(password) > 72 ||
      phone.length > 20 || city.length > 50) {
    return res.status(400).json({
      success: false,
      message: 'Provide a valid name and email; password must be at least 8 characters and no more than 72 UTF-8 bytes.'
    });
  }

  let connection;
  let lockAcquired = false;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    const lockName = `mountainmate_customer_id:${process.env.DB_NAME || 'Tourdb_Final'}`.slice(0, 64);
    const [lockRows] = await connection.execute('SELECT GET_LOCK(?, 10) AS acquired', [lockName]);
    if (lockRows[0]?.acquired !== 1) {
      return res.status(503).json({ success: false, message: 'Registration is busy. Please try again.' });
    }
    lockAcquired = true;
    await connection.beginTransaction();
    transactionStarted = true;

    const passwordHash = await bcrypt.hash(password, 12);
    const [userResult] = await connection.execute(
      'INSERT INTO `User` (Email, PasswordHash, Role, IsActive) VALUES (?, ?, ?, ?)',
      [email, passwordHash, 'Customer', true]
    );
    const [customerRows] = await connection.execute(
      'SELECT COALESCE(MAX(CustomerID), 0) + 1 AS nextCustomerID FROM Customer'
    );
    const customerId = Number(customerRows[0]?.nextCustomerID);
    if (!Number.isSafeInteger(customerId) || customerId < 1 || customerId > 2147483647) {
      throw new Error('Customer ID range is exhausted');
    }
    await connection.execute(
      'INSERT INTO Customer (CustomerID, CustomerName, CustomerPhone, Email, City, UserID) VALUES (?, ?, ?, ?, ?, ?)',
      [customerId, name, phone || null, email, city || null, userResult.insertId]
    );
    await connection.commit();
    transactionStarted = false;

    return sendSession(res, { UserID: userResult.insertId, Email: email, Role: 'Customer' }, 201);
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    if (isDuplicateEmailError(error)) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    return next(error);
  } finally {
    if (connection) {
      if (lockAcquired) {
        await connection.execute('SELECT RELEASE_LOCK(?)', [`mountainmate_customer_id:${process.env.DB_NAME || 'Tourdb_Final'}`.slice(0, 64)]).catch(() => {});
      }
      connection.release();
    }
  }
};

export const login = async (req, res, next) => {
  const email = cleanString(req.body?.email).toLowerCase();
  const password = req.body?.password;
  if (!emailPattern.test(email) || email.length > 60 || typeof password !== 'string' ||
      password.length === 0 || passwordByteLength(password) > 72) {
    return res.status(400).json({
      success: false,
      message: 'A valid email and password of no more than 72 UTF-8 bytes are required.'
    });
  }

  try {
    const [rows] = await db.execute(
      'SELECT UserID, Email, PasswordHash, Role, IsActive FROM `User` WHERE Email = ? LIMIT 1',
      [email]
    );
    const user = rows[0];
    if (!user) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    const passwordMatches = await bcrypt.compare(password, user.PasswordHash);
    if (!passwordMatches) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    if (!user.IsActive) return res.status(403).json({ success: false, message: 'This account is inactive.' });
    return sendSession(res, user);
  } catch (error) {
    return next(error);
  }
};
