import db from '../config/db.js';

export const getCustomerPayments = async (req, res, next) => {
  try {
    const [customerRows] = await db.execute(
      'SELECT CustomerID FROM Customer WHERE UserID = ? LIMIT 1',
      [req.user.userId]
    );
    if (!customerRows.length) {
      return res.status(403).json({ success: false, message: 'A customer profile is required to view payments.' });
    }

    const [rows] = await db.execute(
      `SELECT p.PaymentID, p.BookingID, p.Amount, p.Method,
              DATE_FORMAT(p.PaymentDate, '%Y-%m-%d') AS PaymentDate, p.PayStatus,
              b.BookingDate, b.NumPersons, b.Status AS BookingStatus,
              t.TourID, t.TourName
       FROM Payment AS p
       INNER JOIN Booking AS b ON b.BookingID = p.BookingID
       INNER JOIN Tour AS t ON t.TourID = b.TourID
       WHERE b.CustomerID = ?
       ORDER BY p.PaymentDate DESC, p.PaymentID DESC`,
      [customerRows[0].CustomerID]
    );

    return res.json({
      success: true,
      payments: rows.map((row) => ({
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
        tour: { tourId: row.TourID, tourName: row.TourName }
      }))
    });
  } catch (error) { return next(error); }
};
