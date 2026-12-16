import db from '../config/db.js';

const MAX_INT = 2147483647;
const MAX_AMOUNT = 99999999.99;
const PAYMENT_ID_LOCK = `mountainmate_payment_id:${process.env.DB_NAME || 'Tourdb_Final'}`.slice(0, 64);

class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const parseId = (value, name) => {
  const text = typeof value === 'number' ? String(value) : value;
  if (typeof text !== 'string' || !/^\d+$/.test(text)) return null;
  const id = Number(text);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_INT ? id : null;
};

const parsePayment = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new RequestError(400, 'A payment object is required.');
  const allowed = new Set(['bookingId', 'amount', 'method', 'paymentDate', 'payStatus']);
  if (Object.keys(body).some((key) => !allowed.has(key))) {
    throw new RequestError(400, 'Only bookingId, amount, method, paymentDate, and payStatus can be provided.');
  }

  const bookingId = parseId(body.bookingId, 'bookingId');
  if (bookingId === null) throw new RequestError(400, 'bookingId must be a positive integer.');

  const amountText = typeof body.amount === 'number' && Number.isFinite(body.amount) ? String(body.amount) : '';
  if (!/^\d+(?:\.\d{1,2})?$/.test(amountText) || Number(amountText) > MAX_AMOUNT) {
    throw new RequestError(400, 'Amount must be a non-negative value with up to two decimal places within the Payment table limit.');
  }

  const method = typeof body.method === 'string' ? body.method.trim() : '';
  if (!method || [...method].length > 30) throw new RequestError(400, 'Method is required and must be at most 30 characters.');

  const payStatus = typeof body.payStatus === 'string' ? body.payStatus.trim() : '';
  if (!payStatus || [...payStatus].length > 30) throw new RequestError(400, 'Payment status is required and must be at most 30 characters.');

  const paymentDate = body.paymentDate;
  if (typeof paymentDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) {
    throw new RequestError(400, 'paymentDate must be a valid date in YYYY-MM-DD format.');
  }
  const [year, month, day] = paymentDate.split('-').map(Number);
  const parsedDate = new Date(Date.UTC(year, month - 1, day));
  if (parsedDate.getUTCFullYear() !== year || parsedDate.getUTCMonth() !== month - 1 || parsedDate.getUTCDate() !== day) {
    throw new RequestError(400, 'paymentDate must be a valid calendar date.');
  }

  return { bookingId, amount: Number(amountText), method, paymentDate, payStatus };
};

const paymentSelect = `
  SELECT p.PaymentID, p.BookingID, p.Amount, p.Method,
         DATE_FORMAT(p.PaymentDate, '%Y-%m-%d') AS PaymentDate, p.PayStatus,
         b.BookingDate, b.NumPersons, b.Status AS BookingStatus,
         c.CustomerID, c.CustomerName, t.TourID, t.TourName
  FROM Payment AS p
  INNER JOIN Booking AS b ON b.BookingID = p.BookingID
  INNER JOIN Customer AS c ON c.CustomerID = b.CustomerID
  INNER JOIN Tour AS t ON t.TourID = b.TourID`;

const formatPayment = (row) => ({
  paymentId: row.PaymentID,
  bookingId: row.BookingID,
  amount: row.Amount === null ? null : Number(row.Amount),
  method: row.Method,
  paymentDate: row.PaymentDate,
  payStatus: row.PayStatus,
  booking: {
    bookingDate: row.BookingDate,
    numPersons: row.NumPersons,
    status: row.BookingStatus
  },
  customer: { customerId: row.CustomerID, customerName: row.CustomerName },
  tour: { tourId: row.TourID, tourName: row.TourName }
});

const loadPayment = async (executor, paymentId, lock = false) => {
  const [rows] = await executor.execute(
    `${paymentSelect} WHERE p.PaymentID = ? LIMIT 1${lock ? ' FOR UPDATE' : ''}`,
    [paymentId]
  );
  return rows.length ? formatPayment(rows[0]) : null;
};

const respondError = (error, res, next) => {
  if (error instanceof RequestError) return res.status(error.status).json({ success: false, message: error.message });
  if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
    return res.status(400).json({ success: false, message: 'The selected booking does not exist.' });
  }
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'A payment with this identifier already exists.' });
  if (['ER_DATA_TOO_LONG', 'ER_TRUNCATED_WRONG_VALUE', 'ER_WARN_DATA_OUT_OF_RANGE', 'ER_BAD_NULL_ERROR'].includes(error.code)) {
    return res.status(400).json({ success: false, message: 'One or more payment fields exceed the accepted database format.' });
  }
  return next(error);
};

const parsePathId = (value, res) => {
  const paymentId = parseId(value, 'paymentId');
  if (paymentId === null) res.status(400).json({ success: false, message: 'paymentId must be a positive integer.' });
  return paymentId;
};

export const getAdminPayments = async (req, res, next) => {
  const clauses = [];
  const parameters = [];
  const search = req.query.search;
  if (search !== undefined) {
    if (typeof search !== 'string' || [...search.trim()].length > 100) {
      return res.status(400).json({ success: false, message: 'Search text must be at most 100 characters.' });
    }
    if (search.trim()) {
      const pattern = `%${search.trim()}%`;
      clauses.push('(CAST(p.PaymentID AS CHAR) LIKE ? OR CAST(p.BookingID AS CHAR) LIKE ? OR c.CustomerName LIKE ? OR t.TourName LIKE ?)');
      parameters.push(pattern, pattern, pattern, pattern);
    }
  }

  if (req.query.payStatus !== undefined && req.query.payStatus !== '') {
    if (typeof req.query.payStatus !== 'string' || [...req.query.payStatus].length > 30) {
      return res.status(400).json({ success: false, message: 'payStatus must be at most 30 characters.' });
    }
    clauses.push('p.PayStatus = ?'); parameters.push(req.query.payStatus);
  }
  if (req.query.method !== undefined && req.query.method !== '') {
    if (typeof req.query.method !== 'string' || [...req.query.method].length > 30) {
      return res.status(400).json({ success: false, message: 'method must be at most 30 characters.' });
    }
    clauses.push('p.Method = ?'); parameters.push(req.query.method);
  }
  if (req.query.bookingId !== undefined && req.query.bookingId !== '') {
    const bookingId = parseId(req.query.bookingId, 'bookingId');
    if (bookingId === null) return res.status(400).json({ success: false, message: 'bookingId must be a positive integer.' });
    clauses.push('p.BookingID = ?'); parameters.push(bookingId);
  }

  try {
    const where = clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '';
    const [rows] = await db.execute(`${paymentSelect}${where} ORDER BY p.PaymentDate DESC, p.PaymentID DESC`, parameters);
    return res.json({ success: true, items: rows.map(formatPayment) });
  } catch (error) { return next(error); }
};

export const createAdminPayment = async (req, res, next) => {
  let payment;
  try { payment = parsePayment(req.body); }
  catch (error) { return respondError(error, res, next); }

  let connection;
  let lockAcquired = false;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    const [lockRows] = await connection.execute('SELECT GET_LOCK(?, 10) AS acquired', [PAYMENT_ID_LOCK]);
    if (lockRows[0]?.acquired !== 1) {
      return res.status(503).json({ success: false, message: 'Payment creation is busy. Please try again.' });
    }
    lockAcquired = true;
    await connection.beginTransaction();
    transactionStarted = true;

    const [bookingRows] = await connection.execute('SELECT BookingID FROM Booking WHERE BookingID = ? LIMIT 1', [payment.bookingId]);
    if (!bookingRows.length) throw new RequestError(400, 'The selected booking does not exist.');

    const [idRows] = await connection.execute('SELECT COALESCE(MAX(PaymentID), 0) + 1 AS nextPaymentID FROM Payment');
    const paymentId = Number(idRows[0]?.nextPaymentID);
    if (!Number.isSafeInteger(paymentId) || paymentId < 1 || paymentId > MAX_INT) {
      throw new RequestError(409, 'Payment ID range is exhausted.');
    }

    await connection.execute(
      `INSERT INTO Payment (PaymentID, BookingID, Amount, Method, PaymentDate, PayStatus)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [paymentId, payment.bookingId, payment.amount, payment.method, payment.paymentDate, payment.payStatus]
    );
    const created = await loadPayment(connection, paymentId);
    await connection.commit();
    transactionStarted = false;
    return res.status(201).json({ success: true, message: 'Payment record created.', payment: created });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return respondError(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      if (lockAcquired) await connection.execute('SELECT RELEASE_LOCK(?)', [PAYMENT_ID_LOCK]).catch(() => {});
      connection.release();
    }
  }
};

export const updateAdminPayment = async (req, res, next) => {
  const paymentId = parsePathId(req.params.id, res);
  if (paymentId === null) return;
  let payment;
  try { payment = parsePayment(req.body); }
  catch (error) { return respondError(error, res, next); }

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [existingRows] = await connection.execute('SELECT PaymentID FROM Payment WHERE PaymentID = ? LIMIT 1 FOR UPDATE', [paymentId]);
    if (!existingRows.length) throw new RequestError(404, 'Payment record not found.');
    const [bookingRows] = await connection.execute('SELECT BookingID FROM Booking WHERE BookingID = ? LIMIT 1', [payment.bookingId]);
    if (!bookingRows.length) throw new RequestError(400, 'The selected booking does not exist.');

    await connection.execute(
      `UPDATE Payment SET BookingID = ?, Amount = ?, Method = ?, PaymentDate = ?, PayStatus = ?
       WHERE PaymentID = ?`,
      [payment.bookingId, payment.amount, payment.method, payment.paymentDate, payment.payStatus, paymentId]
    );
    const updated = await loadPayment(connection, paymentId);
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Payment record updated.', payment: updated });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return respondError(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      connection.release();
    }
  }
};

export const deleteAdminPayment = async (req, res, next) => {
  const paymentId = parsePathId(req.params.id, res);
  if (paymentId === null) return;
  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [rows] = await connection.execute('SELECT PaymentID FROM Payment WHERE PaymentID = ? LIMIT 1 FOR UPDATE', [paymentId]);
    if (!rows.length) throw new RequestError(404, 'Payment record not found.');
    await connection.execute('DELETE FROM Payment WHERE PaymentID = ?', [paymentId]);
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Payment record deleted.', paymentId });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return respondError(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      connection.release();
    }
  }
};
