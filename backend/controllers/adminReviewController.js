import db from '../config/db.js';

const MAX_INT = 2147483647;
const MIN_INT = -2147483648;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const parsePositiveId = (value, name) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new RequestError(400, name + ' must be a positive integer.');
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1 || id > MAX_INT) throw new RequestError(400, name + ' is outside the supported range.');
  return id;
};

const parseRating = (value) => {
  if (typeof value !== 'string' || !/^-?\d+$/.test(value)) throw new RequestError(400, 'rating must be a whole number.');
  const rating = Number(value);
  if (!Number.isSafeInteger(rating) || rating < MIN_INT || rating > MAX_INT) throw new RequestError(400, 'rating is outside the supported database range.');
  return rating;
};

const reviewSelect = "SELECT r.ReviewID, r.CustomerID, c.CustomerName, r.TourID, t.TourName, " +
  "r.ReviewRating, r.Comment, DATE_FORMAT(r.ReviewDate, '%Y-%m-%d') AS ReviewDate " +
  'FROM Review AS r INNER JOIN Customer AS c ON c.CustomerID = r.CustomerID ' +
  'INNER JOIN Tour AS t ON t.TourID = r.TourID';

const formatReview = (row) => ({
  reviewId: row.ReviewID,
  customerId: row.CustomerID,
  customerName: row.CustomerName,
  tourId: row.TourID,
  tourName: row.TourName,
  reviewRating: row.ReviewRating,
  comment: row.Comment,
  reviewDate: row.ReviewDate
});

const sendError = (error, res, next) => {
  if (error instanceof RequestError) return res.status(error.status).json({ success: false, message: error.message });
  return next(error);
};

export const getAdminReviews = async (req, res, next) => {
  try {
    const clauses = [];
    const parameters = [];
    if (req.query.search !== undefined) {
      if (typeof req.query.search !== 'string' || [...req.query.search.trim()].length > 100) {
        throw new RequestError(400, 'Search text must be at most 100 characters.');
      }
      if (req.query.search.trim()) {
        const search = '%' + req.query.search.trim() + '%';
        clauses.push('(CAST(r.ReviewID AS CHAR) LIKE ? OR c.CustomerName LIKE ? OR t.TourName LIKE ?)');
        parameters.push(search, search, search);
      }
    }
    if (req.query.rating !== undefined) {
      clauses.push('r.ReviewRating = ?');
      parameters.push(parseRating(req.query.rating));
    }
    if (req.query.tourId !== undefined) {
      clauses.push('r.TourID = ?');
      parameters.push(parsePositiveId(req.query.tourId, 'tourId'));
    }
    if (req.query.customerId !== undefined) {
      clauses.push('r.CustomerID = ?');
      parameters.push(parsePositiveId(req.query.customerId, 'customerId'));
    }

    const whereSql = clauses.length ? ' WHERE ' + clauses.join(' AND ') : '';
    const [rows] = await db.execute(
      reviewSelect + whereSql + ' ORDER BY r.ReviewDate DESC, r.ReviewID DESC',
      parameters
    );
    return res.json({ success: true, resource: 'reviews', items: rows.map(formatReview) });
  } catch (error) {
    return sendError(error, res, next);
  }
};

export const getAdminReviewById = async (req, res, next) => {
  let reviewId;
  try {
    reviewId = parsePositiveId(req.params.reviewId, 'reviewId');
  } catch (error) {
    return sendError(error, res, next);
  }
  try {
    const [rows] = await db.execute(reviewSelect + ' WHERE r.ReviewID = ? LIMIT 1', [reviewId]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Review not found.' });
    return res.json({ success: true, review: formatReview(rows[0]) });
  } catch (error) {
    return next(error);
  }
};

export const getAdminReviewFilters = async (req, res, next) => {
  try {
    const [ratings, tours, customers] = await Promise.all([
      db.execute('SELECT DISTINCT ReviewRating FROM Review WHERE ReviewRating IS NOT NULL ORDER BY ReviewRating'),
      db.execute(
        'SELECT DISTINCT t.TourID, t.TourName FROM Review AS r ' +
        'INNER JOIN Tour AS t ON t.TourID = r.TourID ORDER BY t.TourName, t.TourID'
      ),
      db.execute(
        'SELECT DISTINCT c.CustomerID, c.CustomerName FROM Review AS r ' +
        'INNER JOIN Customer AS c ON c.CustomerID = r.CustomerID ORDER BY c.CustomerName, c.CustomerID'
      )
    ]);
    return res.json({
      success: true,
      filters: {
        ratings: ratings[0].map((row) => row.ReviewRating),
        tours: tours[0].map((row) => ({ tourId: row.TourID, tourName: row.TourName })),
        customers: customers[0].map((row) => ({ customerId: row.CustomerID, customerName: row.CustomerName }))
      }
    });
  } catch (error) {
    return next(error);
  }
};
