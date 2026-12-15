import db from '../config/db.js';

const MAX_INT = 2147483647;

const isPositiveInt = (value) => typeof value === 'number' &&
  Number.isSafeInteger(value) && value > 0 && value <= MAX_INT;

const bookingLockName = () => `mountainmate_booking_id:${process.env.DB_NAME || 'Tourdb_Final'}`.slice(0, 64);

export const createBooking = async (req, res, next) => {
  const tourId = req.body?.TourID;
  const numPersons = req.body?.NumPersons;

  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body) &&
      Object.keys(req.body).some((key) => key.toLowerCase() === 'customerid')) {
    return res.status(400).json({
      success: false,
      message: 'CustomerID is derived from the authenticated account and must not be provided.'
    });
  }

  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) ||
      !isPositiveInt(tourId) || !isPositiveInt(numPersons)) {
    return res.status(400).json({
      success: false,
      message: 'TourID and NumPersons must be positive integers.'
    });
  }

  let connection;
  let lockAcquired = false;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    const lockName = bookingLockName();
    const [lockRows] = await connection.execute('SELECT GET_LOCK(?, 10) AS acquired', [lockName]);
    if (lockRows[0]?.acquired !== 1) {
      return res.status(503).json({ success: false, message: 'Booking is busy. Please try again.' });
    }
    lockAcquired = true;

    await connection.beginTransaction();
    transactionStarted = true;

    const [customerRows] = await connection.execute(
      'SELECT CustomerID FROM Customer WHERE UserID = ? LIMIT 1',
      [req.user.userId]
    );
    if (!customerRows.length) {
      return res.status(403).json({ success: false, message: 'A customer profile is required to book a tour.' });
    }
    const customerId = customerRows[0].CustomerID;

    const [tourRows] = await connection.execute(
      'SELECT TourID FROM Tour WHERE TourID = ? LIMIT 1',
      [tourId]
    );
    if (!tourRows.length) {
      return res.status(404).json({ success: false, message: 'Tour not found.' });
    }

    // BookingID is a regular INT primary key in the existing schema, so allocate it
    // while holding an application-wide advisory lock. No schema changes are needed.
    const [idRows] = await connection.execute(
      'SELECT COALESCE(MAX(BookingID), 0) + 1 AS nextBookingID FROM Booking'
    );
    const bookingId = Number(idRows[0]?.nextBookingID);
    if (!Number.isSafeInteger(bookingId) || bookingId < 1 || bookingId > MAX_INT) {
      throw new Error('Booking ID range is exhausted');
    }

    await connection.execute(
      `INSERT INTO Booking (BookingID, CustomerID, TourID, BookingDate, NumPersons, Status)
       VALUES (?, ?, ?, CURRENT_DATE, ?, ?)`,
      [bookingId, customerId, tourId, numPersons, 'Pending']
    );

    const [createdRows] = await connection.execute(
      `SELECT BookingID, TourID, DATE_FORMAT(BookingDate, '%Y-%m-%d') AS BookingDate, NumPersons, Status
       FROM Booking WHERE BookingID = ? AND CustomerID = ? LIMIT 1`,
      [bookingId, customerId]
    );
    await connection.commit();
    transactionStarted = false;

    const created = createdRows[0];
    return res.status(201).json({
      success: true,
      message: 'Tour booking created.',
      booking: {
        bookingId: created.BookingID,
        tourId: created.TourID,
        bookingDate: created.BookingDate,
        numPersons: created.NumPersons,
        status: created.Status
      }
    });
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback().catch(() => {});
      transactionStarted = false;
    }
    return next(error);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      if (lockAcquired) await connection.execute('SELECT RELEASE_LOCK(?)', [bookingLockName()]).catch(() => {});
      connection.release();
    }
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    const [customerRows] = await db.execute(
      'SELECT CustomerID FROM Customer WHERE UserID = ? LIMIT 1',
      [req.user.userId]
    );
    if (!customerRows.length) {
      return res.status(403).json({ success: false, message: 'A customer profile is required to view bookings.' });
    }

    const [rows] = await db.execute(
      `SELECT
         b.BookingID,
         b.TourID,
         DATE_FORMAT(b.BookingDate, '%Y-%m-%d') AS BookingDate,
         b.NumPersons,
         b.Status,
         t.TourName,
         t.Duration,
         t.TourPrice,
         t.Description
       FROM Booking AS b
       INNER JOIN Tour AS t ON t.TourID = b.TourID
       WHERE b.CustomerID = ?
       ORDER BY b.BookingDate DESC, b.BookingID DESC`,
      [customerRows[0].CustomerID]
    );

    return res.json({
      success: true,
      bookings: rows.map((row) => ({
        bookingId: row.BookingID,
        tourId: row.TourID,
        bookingDate: row.BookingDate,
        numPersons: row.NumPersons,
        status: row.Status,
        tourName: row.TourName,
        duration: row.Duration,
        tourPrice: row.TourPrice === null ? null : Number(row.TourPrice),
        description: row.Description
      }))
    });
  } catch (error) {
    return next(error);
  }
};

const ACTIVE_DISCOUNT_CONDITION = `
  d.DiscountID IS NOT NULL
  AND d.StartDate IS NOT NULL
  AND d.EndDate IS NOT NULL
  AND CURRENT_DATE BETWEEN d.StartDate AND d.EndDate
  AND d.Percentage IS NOT NULL
  AND d.Percentage BETWEEN 0 AND 100
  AND t.TourPrice IS NOT NULL
  AND t.TourPrice >= 0`;

const nullableAmount = (value) => {
  if (value === null || value === undefined) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
};

export const getMyBookingSummary = async (req, res, next) => {
  try {
    const [customerRows] = await db.execute(
      'SELECT CustomerID FROM Customer WHERE UserID = ? LIMIT 1',
      [req.user.userId]
    );
    if (!customerRows.length) {
      return res.status(403).json({ success: false, message: 'A customer profile is required to view booking summaries.' });
    }

    const [rows] = await db.execute(
      `WITH booking_totals AS (
         SELECT
           b.TourID,
           COUNT(*) AS TotalBookings,
           COALESCE(SUM(COALESCE(b.NumPersons, 0)), 0) AS TotalPersons,
           SUM(CASE WHEN b.Status = 'Pending' THEN 1 ELSE 0 END) AS PendingBookings,
           SUM(CASE WHEN b.Status = 'Confirmed' THEN 1 ELSE 0 END) AS ConfirmedBookings,
           SUM(CASE WHEN b.Status = 'Cancelled' THEN 1 ELSE 0 END) AS CancelledBookings,
           COALESCE(SUM(CASE WHEN b.Status IN ('Pending', 'Confirmed') THEN COALESCE(b.NumPersons, 0) ELSE 0 END), 0) AS ActivePersons
         FROM Booking AS b
         WHERE b.CustomerID = ?
         GROUP BY b.TourID
       ), tour_pricing AS (
         SELECT
           t.TourID,
           t.TourName,
           CASE WHEN t.TourPrice IS NOT NULL AND t.TourPrice >= 0 THEN t.TourPrice ELSE NULL END AS OriginalPrice,
           CASE WHEN ${ACTIVE_DISCOUNT_CONDITION} THEN d.Percentage ELSE NULL END AS DiscountPercentage,
           CASE WHEN ${ACTIVE_DISCOUNT_CONDITION} THEN d.DiscountTitle ELSE NULL END AS DiscountTitle,
           CASE
             WHEN t.TourPrice IS NULL OR t.TourPrice < 0 THEN NULL
             WHEN ${ACTIVE_DISCOUNT_CONDITION} THEN ROUND(t.TourPrice - (t.TourPrice * d.Percentage / 100), 2)
             ELSE t.TourPrice
           END AS FinalPrice
         FROM booking_totals AS bt
         INNER JOIN Tour AS t ON t.TourID = bt.TourID
         LEFT JOIN Discount AS d ON d.DiscountID = t.DiscountID
       )
       SELECT
         bt.TourID,
         tp.TourName,
         bt.TotalBookings,
         bt.TotalPersons,
         bt.PendingBookings,
         bt.ConfirmedBookings,
         bt.CancelledBookings,
         bt.ActivePersons,
         tp.OriginalPrice,
         tp.DiscountPercentage,
         tp.DiscountTitle,
         tp.FinalPrice,
         CASE WHEN tp.FinalPrice IS NULL THEN NULL ELSE ROUND(bt.ActivePersons * tp.FinalPrice, 2) END AS EstimatedActiveCost
       FROM booking_totals AS bt
       INNER JOIN tour_pricing AS tp ON tp.TourID = bt.TourID
       ORDER BY tp.TourName, bt.TourID`,
      [customerRows[0].CustomerID]
    );

    return res.json({
      success: true,
      summaries: rows.map((row) => ({
        tourId: row.TourID,
        tourName: row.TourName,
        totalBookings: Number(row.TotalBookings),
        totalPersons: Number(row.TotalPersons),
        pendingBookings: Number(row.PendingBookings),
        confirmedBookings: Number(row.ConfirmedBookings),
        cancelledBookings: Number(row.CancelledBookings),
        activePersons: Number(row.ActivePersons),
        originalPrice: nullableAmount(row.OriginalPrice),
        discountPercentage: row.DiscountPercentage === null ? null : Number(row.DiscountPercentage),
        discountTitle: row.DiscountTitle,
        finalPrice: nullableAmount(row.FinalPrice),
        estimatedActiveCost: nullableAmount(row.EstimatedActiveCost)
      }))
    });
  } catch (error) {
    return next(error);
  }
};
