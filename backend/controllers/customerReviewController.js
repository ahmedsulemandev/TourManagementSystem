import db from '../config/db.js';

const MAX_INT = 2147483647;
const MAX_COMMENT_CHARACTERS = 2000;
const reviewIdLockName = () => `mountainmate_review_id:${process.env.DB_NAME || 'Tourdb_Final'}`.slice(0, 64);

class RequestError extends Error {
  constructor(status, message, code = undefined) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const parsePayload = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new RequestError(400, 'A review object is required.');
  const accepted = new Set(['TourID', 'ReviewRating', 'Comment', 'confirmDuplicate']);
  if (Object.keys(body).some((key) => !accepted.has(key))) {
    throw new RequestError(400, 'Only TourID, ReviewRating, Comment, and confirmDuplicate are accepted.');
  }

  const { TourID: tourId, ReviewRating: rating, Comment: rawComment, confirmDuplicate = false } = body;
  if (typeof tourId !== 'number' || !Number.isSafeInteger(tourId) || tourId < 1 || tourId > MAX_INT) {
    throw new RequestError(400, 'TourID must be a positive integer.');
  }
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new RequestError(400, 'ReviewRating must be an integer from 1 to 5.');
  }
  if (typeof rawComment !== 'string') throw new RequestError(400, 'Comment is required.');
  const comment = rawComment.trim();
  if (!comment || [...comment].length > MAX_COMMENT_CHARACTERS) {
    throw new RequestError(400, `Comment is required and must be at most ${MAX_COMMENT_CHARACTERS} characters.`);
  }
  if (typeof confirmDuplicate !== 'boolean') throw new RequestError(400, 'confirmDuplicate must be true or false.');
  return { tourId, rating, comment, confirmDuplicate };
};

const formatReview = (row) => ({
  reviewId: row.ReviewID,
  tourId: row.TourID,
  tourName: row.TourName,
  rating: row.ReviewRating,
  comment: row.Comment,
  reviewDate: row.ReviewDate
});

const sendError = (error, res, next) => {
  if (error instanceof RequestError) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
      ...(error.code ? { code: error.code } : {})
    });
  }
  if (error.code === 'ER_DATA_TOO_LONG' || error.code === 'ER_BAD_NULL_ERROR') {
    return res.status(400).json({ success: false, message: 'The review comment exceeds the accepted format.' });
  }
  return next(error);
};

export const getMyReviews = async (req, res, next) => {
  try {
    const [customerRows] = await db.execute(
      'SELECT CustomerID FROM Customer WHERE UserID = ? LIMIT 1',
      [req.user.userId]
    );
    if (!customerRows.length) return res.status(403).json({ success: false, message: 'A customer profile is required to view reviews.' });

    const [rows] = await db.execute(
      `SELECT r.ReviewID, r.TourID, t.TourName, r.ReviewRating, r.Comment,
              DATE_FORMAT(r.ReviewDate, '%Y-%m-%d') AS ReviewDate
       FROM Review AS r
       INNER JOIN Tour AS t ON t.TourID = r.TourID
       WHERE r.CustomerID = ?
       ORDER BY r.ReviewDate DESC, r.ReviewID DESC`,
      [customerRows[0].CustomerID]
    );
    return res.json({ success: true, reviews: rows.map(formatReview) });
  } catch (error) { return next(error); }
};

export const createCustomerReview = async (req, res, next) => {
  let payload;
  try { payload = parsePayload(req.body); }
  catch (error) { return sendError(error, res, next); }

  let connection;
  let lockAcquired = false;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    const lockName = reviewIdLockName();
    const [lockRows] = await connection.execute('SELECT GET_LOCK(?, 10) AS acquired', [lockName]);
    if (lockRows[0]?.acquired !== 1) {
      return res.status(503).json({ success: false, message: 'Review submission is busy. Please try again.' });
    }
    lockAcquired = true;
    await connection.beginTransaction();
    transactionStarted = true;

    const [customerRows] = await connection.execute(
      'SELECT CustomerID FROM Customer WHERE UserID = ? LIMIT 1',
      [req.user.userId]
    );
    if (!customerRows.length) throw new RequestError(403, 'A customer profile is required to submit a review.');
    const customerId = customerRows[0].CustomerID;

    const [tourRows] = await connection.execute('SELECT TourID FROM Tour WHERE TourID = ? LIMIT 1', [payload.tourId]);
    if (!tourRows.length) throw new RequestError(404, 'Tour not found.');

    const [existingReviews] = await connection.execute(
      'SELECT ReviewID FROM Review WHERE CustomerID = ? AND TourID = ? LIMIT 1',
      [customerId, payload.tourId]
    );
    if (existingReviews.length && !payload.confirmDuplicate) {
      throw new RequestError(409, 'You have already reviewed this tour. Confirm if you want to submit another review.', 'DUPLICATE_REVIEW');
    }

    const [idRows] = await connection.execute('SELECT COALESCE(MAX(ReviewID), 0) + 1 AS nextReviewID FROM Review');
    const reviewId = Number(idRows[0]?.nextReviewID);
    if (!Number.isSafeInteger(reviewId) || reviewId < 1 || reviewId > MAX_INT) throw new Error('Review ID range is exhausted');

    await connection.execute(
      `INSERT INTO Review (ReviewID, CustomerID, TourID, ReviewRating, Comment, ReviewDate)
       VALUES (?, ?, ?, ?, ?, CURRENT_DATE)`,
      [reviewId, customerId, payload.tourId, payload.rating, payload.comment]
    );

    const [createdRows] = await connection.execute(
      `SELECT r.ReviewID, r.TourID, t.TourName, r.ReviewRating, r.Comment,
              DATE_FORMAT(r.ReviewDate, '%Y-%m-%d') AS ReviewDate
       FROM Review AS r INNER JOIN Tour AS t ON t.TourID = r.TourID
       WHERE r.ReviewID = ? AND r.CustomerID = ? LIMIT 1`,
      [reviewId, customerId]
    );
    await connection.commit();
    transactionStarted = false;
    return res.status(201).json({ success: true, message: 'Your review was submitted.', review: formatReview(createdRows[0]) });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return sendError(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      if (lockAcquired) await connection.execute('SELECT RELEASE_LOCK(?)', [reviewIdLockName()]).catch(() => {});
      connection.release();
    }
  }
};
