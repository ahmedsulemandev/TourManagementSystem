import db from '../config/db.js';

const MAX_INT = 2147483647;

class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const parseId = (value, name) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new RequestError(400, `${name} must be a positive integer.`);
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1 || id > MAX_INT) throw new RequestError(400, `${name} is outside the supported range.`);
  return id;
};

const parseSearch = (value) => {
  if (typeof value !== 'string' || [...value.trim()].length > 100) throw new RequestError(400, 'Search text must be at most 100 characters.');
  return value.trim();
};

const respondError = (error, res, next) => error instanceof RequestError
  ? res.status(error.status).json({ success: false, message: error.message })
  : next(error);

const bookingSelect = `SELECT b.BookingID, b.TourID, t.TourName,
  DATE_FORMAT(b.BookingDate, '%Y-%m-%d') AS BookingDate, b.NumPersons, b.Status
  FROM Booking AS b INNER JOIN Tour AS t ON t.TourID = b.TourID`;

const reviewSelect = `SELECT r.ReviewID, r.TourID, t.TourName, r.ReviewRating,
  r.Comment, DATE_FORMAT(r.ReviewDate, '%Y-%m-%d') AS ReviewDate
  FROM Review AS r INNER JOIN Tour AS t ON t.TourID = r.TourID`;

const formatBooking = (row) => ({
  bookingId: row.BookingID, tourId: row.TourID, tourName: row.TourName,
  bookingDate: row.BookingDate, numPersons: row.NumPersons, status: row.Status
});
const formatReview = (row) => ({
  reviewId: row.ReviewID, tourId: row.TourID, tourName: row.TourName,
  reviewRating: row.ReviewRating, comment: row.Comment, reviewDate: row.ReviewDate
});

export const getStaffBookings = async (req, res, next) => {
  try {
    const clauses = [];
    const params = [];
    if (req.query.search !== undefined) {
      const search = parseSearch(req.query.search);
      if (search) {
        const id = /^\d+$/.test(search) && Number(search) <= MAX_INT ? Number(search) : null;
        clauses.push(id === null ? 't.TourName LIKE ?' : '(b.BookingID = ? OR t.TourName LIKE ?)');
        if (id === null) params.push(`%${search}%`);
        else params.push(id, `%${search}%`);
      }
    }
    if (req.query.status !== undefined && req.query.status !== '') {
      if (typeof req.query.status !== 'string' || !['Pending', 'Confirmed', 'Cancelled'].includes(req.query.status)) {
        throw new RequestError(400, 'Status must be Pending, Confirmed, or Cancelled.');
      }
      clauses.push('b.Status = ?'); params.push(req.query.status);
    }
    const [rows] = await db.execute(bookingSelect + (clauses.length ? ' WHERE ' + clauses.join(' AND ') : '') + ' ORDER BY b.BookingDate DESC, b.BookingID DESC', params);
    return res.json({ success: true, resource: 'bookings', items: rows.map(formatBooking) });
  } catch (error) { return respondError(error, res, next); }
};

export const getStaffBookingById = async (req, res, next) => {
  try {
    const id = parseId(req.params.bookingId, 'bookingId');
    const [rows] = await db.execute(bookingSelect + ' WHERE b.BookingID = ? LIMIT 1', [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Booking not found.' });
    return res.json({ success: true, booking: formatBooking(rows[0]) });
  } catch (error) { return respondError(error, res, next); }
};

export const getStaffBookingFilters = async (req, res, next) => {
  try {
    const [rows] = await db.execute('SELECT DISTINCT Status FROM Booking WHERE Status IS NOT NULL ORDER BY Status');
    return res.json({ success: true, filters: { statuses: rows.map((row) => row.Status) } });
  } catch (error) { return next(error); }
};

export const getStaffReviews = async (req, res, next) => {
  try {
    const clauses = [];
    const params = [];
    if (req.query.search !== undefined) {
      const search = parseSearch(req.query.search);
      if (search) {
        const id = /^\d+$/.test(search) && Number(search) <= MAX_INT ? Number(search) : null;
        clauses.push(id === null ? 't.TourName LIKE ?' : '(r.ReviewID = ? OR t.TourName LIKE ?)');
        if (id === null) params.push(`%${search}%`);
        else params.push(id, `%${search}%`);
      }
    }
    if (req.query.rating !== undefined && req.query.rating !== '') {
      if (typeof req.query.rating !== 'string' || !/^-?\d+$/.test(req.query.rating) || Number(req.query.rating) < -2147483648 || Number(req.query.rating) > MAX_INT) throw new RequestError(400, 'rating must be a whole number in the supported range.');
      clauses.push('r.ReviewRating = ?'); params.push(Number(req.query.rating));
    }
    if (req.query.tourId !== undefined && req.query.tourId !== '') {
      clauses.push('r.TourID = ?'); params.push(parseId(req.query.tourId, 'tourId'));
    }
    const [rows] = await db.execute(reviewSelect + (clauses.length ? ' WHERE ' + clauses.join(' AND ') : '') + ' ORDER BY r.ReviewDate DESC, r.ReviewID DESC', params);
    return res.json({ success: true, resource: 'reviews', items: rows.map(formatReview) });
  } catch (error) { return respondError(error, res, next); }
};

export const getStaffReviewById = async (req, res, next) => {
  try {
    const id = parseId(req.params.reviewId, 'reviewId');
    const [rows] = await db.execute(reviewSelect + ' WHERE r.ReviewID = ? LIMIT 1', [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Review not found.' });
    return res.json({ success: true, review: formatReview(rows[0]) });
  } catch (error) { return respondError(error, res, next); }
};

export const getStaffReviewFilters = async (req, res, next) => {
  try {
    const [ratings, tours] = await Promise.all([
      db.execute('SELECT DISTINCT ReviewRating FROM Review WHERE ReviewRating IS NOT NULL ORDER BY ReviewRating'),
      db.execute('SELECT DISTINCT t.TourID, t.TourName FROM Review AS r INNER JOIN Tour AS t ON t.TourID = r.TourID ORDER BY t.TourName, t.TourID')
    ]);
    return res.json({ success: true, filters: {
      ratings: ratings[0].map((row) => row.ReviewRating),
      tours: tours[0].map((row) => ({ tourId: row.TourID, tourName: row.TourName }))
    } });
  } catch (error) { return next(error); }
};
