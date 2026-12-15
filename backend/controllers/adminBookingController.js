import db from '../config/db.js';

const MAX_INT = 2147483647;
const BOOKING_STATUSES = Object.freeze(['Pending', 'Confirmed', 'Cancelled']);
const UPDATE_STATUSES = Object.freeze(['Confirmed', 'Cancelled']);

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const parseBookingId = (value) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_INT ? id : null;
};

const bookingSelect = 'SELECT b.BookingID, b.CustomerID, c.CustomerName, c.Email AS CustomerEmail, ' +
  'c.CustomerPhone, c.City AS CustomerCity, b.TourID, t.TourName, ' +
  "DATE_FORMAT(b.BookingDate, '%Y-%m-%d') AS BookingDate, b.NumPersons, b.Status " +
  'FROM Booking AS b INNER JOIN Customer AS c ON c.CustomerID = b.CustomerID ' +
  'INNER JOIN Tour AS t ON t.TourID = b.TourID';

const formatPayment = (row) => ({
  paymentId: row.PaymentID,
  amount: row.Amount === null ? null : Number(row.Amount),
  method: row.Method,
  paymentDate: row.PaymentDate,
  payStatus: row.PayStatus
});

const addPayments = async (executor, bookings) => {
  if (!bookings.length) return bookings;
  const placeholders = bookings.map(() => '?').join(', ');
  const bookingIds = bookings.map((booking) => booking.bookingId);
  const [paymentRows] = await executor.execute(
    "SELECT PaymentID, BookingID, Amount, Method, DATE_FORMAT(PaymentDate, '%Y-%m-%d') AS PaymentDate, PayStatus " +
    'FROM Payment WHERE BookingID IN (' + placeholders + ') ORDER BY BookingID, PaymentDate, PaymentID',
    bookingIds
  );
  const paymentsByBooking = new Map(bookingIds.map((id) => [Number(id), []]));
  for (const row of paymentRows) paymentsByBooking.get(Number(row.BookingID))?.push(formatPayment(row));
  return bookings.map((booking) => ({ ...booking, payments: paymentsByBooking.get(Number(booking.bookingId)) || [] }));
};

const formatBooking = (row) => ({
  bookingId: row.BookingID,
  customer: {
    customerId: row.CustomerID,
    customerName: row.CustomerName,
    email: row.CustomerEmail,
    phone: row.CustomerPhone,
    city: row.CustomerCity
  },
  tourId: row.TourID,
  tourName: row.TourName,
  bookingDate: row.BookingDate,
  numPersons: row.NumPersons,
  status: row.Status
});

const loadBooking = async (executor, bookingId) => {
  const [rows] = await executor.execute(bookingSelect + ' WHERE b.BookingID = ? LIMIT 1', [bookingId]);
  if (!rows.length) return null;
  return (await addPayments(executor, [formatBooking(rows[0])]))[0];
};

const sendError = (error, res, next) => {
  if (error instanceof RequestError) return res.status(error.status).json({ success: false, message: error.message });
  if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
    return res.status(400).json({ success: false, message: 'The booking references an unavailable related record.' });
  }
  return next(error);
};

export const getAdminBookings = async (req, res, next) => {
  const clauses = [];
  const parameters = [];
  if (req.query.bookingId !== undefined) {
    const bookingId = parseBookingId(req.query.bookingId);
    if (bookingId === null) return res.status(400).json({ success: false, message: 'bookingId must be a positive integer.' });
    clauses.push('b.BookingID = ?');
    parameters.push(bookingId);
  }
  if (req.query.status !== undefined) {
    if (typeof req.query.status !== 'string' || !BOOKING_STATUSES.includes(req.query.status)) {
      return res.status(400).json({ success: false, message: 'Status must be Pending, Confirmed, or Cancelled.' });
    }
    clauses.push('b.Status = ?');
    parameters.push(req.query.status);
  }

  try {
    const whereSql = clauses.length ? ' WHERE ' + clauses.join(' AND ') : '';
    const [rows] = await db.execute(bookingSelect + whereSql + ' ORDER BY b.BookingDate DESC, b.BookingID DESC', parameters);
    const bookings = await addPayments(db, rows.map(formatBooking));
    return res.json({ success: true, resource: 'bookings', items: bookings });
  } catch (error) {
    return next(error);
  }
};

export const getAdminBookingById = async (req, res, next) => {
  const bookingId = parseBookingId(req.params.bookingId);
  if (bookingId === null) return res.status(400).json({ success: false, message: 'bookingId must be a positive integer.' });
  try {
    const booking = await loadBooking(db, bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found.' });
    return res.json({ success: true, booking });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminBookingStatus = async (req, res, next) => {
  const bookingId = parseBookingId(req.params.bookingId);
  if (bookingId === null) return res.status(400).json({ success: false, message: 'bookingId must be a positive integer.' });
  const { status } = req.body || {};
  if (!UPDATE_STATUSES.includes(status)) {
    return res.status(400).json({ success: false, message: 'A Pending booking can be changed to Confirmed or Cancelled.' });
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [rows] = await connection.execute('SELECT Status FROM Booking WHERE BookingID = ? LIMIT 1 FOR UPDATE', [bookingId]);
    if (!rows.length) throw new RequestError(404, 'Booking not found.');
    if (rows[0].Status !== 'Pending') {
      throw new RequestError(409, 'Only Pending bookings can be changed. This booking has already been resolved.');
    }
    await connection.execute('UPDATE Booking SET Status = ? WHERE BookingID = ? AND Status = ?', [status, bookingId, 'Pending']);
    const booking = await loadBooking(connection, bookingId);
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Booking status changed to ' + status + '.', booking });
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
