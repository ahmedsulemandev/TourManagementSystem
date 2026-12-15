import db from '../config/db.js';

const MAX_INT = 2147483647;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const parseCustomerId = (value) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_INT ? id : null;
};

const parseCustomerPayload = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new RequestError(400, 'A customer object is required.');
  const editableFields = new Set(['customerName', 'email', 'customerPhone', 'city']);
  if (Object.keys(body).some((key) => !editableFields.has(key))) {
    throw new RequestError(400, 'Only customer name, email, phone, and city can be changed here.');
  }

  const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const customerPhone = body.customerPhone === undefined || body.customerPhone === null ? '' : body.customerPhone;
  const city = body.city === undefined || body.city === null ? '' : body.city;
  if (!customerName || [...customerName].length > 50) throw new RequestError(400, 'Customer name is required and must be at most 50 characters.');
  if (!email || email.length > 60 || !EMAIL_PATTERN.test(email)) throw new RequestError(400, 'Provide a valid email address of at most 60 characters.');
  if (typeof customerPhone !== 'string' || customerPhone.trim().length > 20) throw new RequestError(400, 'Phone must be text of at most 20 characters.');
  if (typeof city !== 'string' || city.trim().length > 50) throw new RequestError(400, 'City must be text of at most 50 characters.');
  return { customerName, email, customerPhone: customerPhone.trim() || null, city: city.trim() || null };
};

const customerSelect = 'SELECT c.CustomerID, c.CustomerName, c.CustomerPhone, c.Email AS ProfileEmail, ' +
  'c.City, c.UserID, u.Email AS AccountEmail, u.Role AS AccountRole ' +
  'FROM Customer AS c LEFT JOIN `User` AS u ON u.UserID = c.UserID';

const formatCustomer = (row) => ({
  customerId: row.CustomerID,
  customerName: row.CustomerName,
  customerPhone: row.CustomerPhone,
  email: row.AccountEmail || row.ProfileEmail,
  city: row.City
});

const sendError = (error, res, next) => {
  if (error instanceof RequestError) return res.status(error.status).json({ success: false, message: error.message });
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'That email address is already assigned to an account.' });
  if (['ER_DATA_TOO_LONG', 'ER_TRUNCATED_WRONG_VALUE', 'ER_BAD_NULL_ERROR'].includes(error.code)) {
    return res.status(400).json({ success: false, message: 'One or more customer fields exceed the accepted database format.' });
  }
  return next(error);
};

export const getAdminCustomers = async (req, res, next) => {
  const search = req.query.search;
  if (search !== undefined && (typeof search !== 'string' || [...search.trim()].length > 100)) {
    return res.status(400).json({ success: false, message: 'Search text must be at most 100 characters.' });
  }
  const params = [];
  let whereSql = '';
  if (search?.trim()) {
    const pattern = '%' + search.trim() + '%';
    whereSql = ' WHERE CAST(c.CustomerID AS CHAR) LIKE ? OR c.CustomerName LIKE ? OR COALESCE(u.Email, c.Email) LIKE ?';
    params.push(pattern, pattern, pattern);
  }
  try {
    const [rows] = await db.execute(customerSelect + whereSql + ' ORDER BY c.CustomerName, c.CustomerID', params);
    return res.json({ success: true, resource: 'customers', items: rows.map(formatCustomer) });
  } catch (error) {
    return next(error);
  }
};

export const getAdminCustomerById = async (req, res, next) => {
  const customerId = parseCustomerId(req.params.customerId);
  if (customerId === null) return res.status(400).json({ success: false, message: 'customerId must be a positive integer.' });
  try {
    const [rows] = await db.execute(customerSelect + ' WHERE c.CustomerID = ? LIMIT 1', [customerId]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Customer not found.' });
    return res.json({ success: true, customer: formatCustomer(rows[0]) });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminCustomer = async (req, res, next) => {
  const customerId = parseCustomerId(req.params.customerId);
  if (customerId === null) return res.status(400).json({ success: false, message: 'customerId must be a positive integer.' });
  let customer;
  try {
    customer = parseCustomerPayload(req.body);
  } catch (error) {
    return sendError(error, res, next);
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [rows] = await connection.execute(
      'SELECT c.CustomerID, c.UserID, u.Role AS AccountRole FROM Customer AS c LEFT JOIN `User` AS u ON u.UserID = c.UserID WHERE c.CustomerID = ? LIMIT 1 FOR UPDATE',
      [customerId]
    );
    if (!rows.length) throw new RequestError(404, 'Customer not found.');
    const existing = rows[0];
    if (existing.UserID !== null && existing.AccountRole !== 'Customer') {
      throw new RequestError(409, 'The linked account is not a Customer account, so its login email cannot be changed safely.');
    }
    if (existing.UserID !== null) {
      const [duplicateRows] = await connection.execute(
        'SELECT UserID FROM `User` WHERE Email = ? AND UserID <> ? LIMIT 1',
        [customer.email, existing.UserID]
      );
      if (duplicateRows.length) throw new RequestError(409, 'That email address is already assigned to another account.');
      await connection.execute('UPDATE `User` SET Email = ? WHERE UserID = ? AND Role = ?', [customer.email, existing.UserID, 'Customer']);
    }
    await connection.execute(
      'UPDATE Customer SET CustomerName = ?, CustomerPhone = ?, Email = ?, City = ? WHERE CustomerID = ?',
      [customer.customerName, customer.customerPhone, customer.email, customer.city, customerId]
    );
    const [updatedRows] = await connection.execute(customerSelect + ' WHERE c.CustomerID = ? LIMIT 1', [customerId]);
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Customer information updated.', customer: formatCustomer(updatedRows[0]) });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return sendError(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      connection.release();
    }
  }
};
