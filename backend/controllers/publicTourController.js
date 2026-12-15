import db from '../config/db.js';

const ACTIVE_DISCOUNT_CONDITION = `
  d.DiscountID IS NOT NULL
  AND d.StartDate IS NOT NULL
  AND d.EndDate IS NOT NULL
  AND CURRENT_DATE BETWEEN d.StartDate AND d.EndDate
  AND d.Percentage IS NOT NULL
  AND d.Percentage BETWEEN 0 AND 100
  AND t.TourPrice IS NOT NULL
  AND t.TourPrice >= 0`;

const buildTourSelect = ({ includeGuide = false } = {}) => `
  SELECT
    t.TourID,
    t.TourName,
    t.Duration,
    t.TourPrice,
    t.Description,
    ${includeGuide ? 't.GuideID, g.GuideID AS JoinedGuideID, g.GuideName, g.GuidePhone,' : ''}
    d.DiscountID,
    d.DiscountTitle,
    d.Percentage AS DiscountPercentage,
    DATE_FORMAT(d.StartDate, '%Y-%m-%d') AS DiscountStartDate,
    DATE_FORMAT(d.EndDate, '%Y-%m-%d') AS DiscountEndDate,
    CASE WHEN ${ACTIVE_DISCOUNT_CONDITION} THEN 1 ELSE 0 END AS IsDiscountActive,
    CASE WHEN ${ACTIVE_DISCOUNT_CONDITION}
      THEN ROUND(t.TourPrice - (t.TourPrice * d.Percentage / 100), 2)
      ELSE NULL END AS DiscountFinalPrice,
    COALESCE(review_summary.ReviewCount, 0) AS ReviewCount,
    review_summary.AverageReviewRating
  FROM Tour AS t
  ${includeGuide ? 'LEFT JOIN Guide AS g ON g.GuideID = t.GuideID' : ''}
  LEFT JOIN Discount AS d ON d.DiscountID = t.DiscountID
  LEFT JOIN (
    SELECT
      TourID,
      COUNT(*) AS ReviewCount,
      ROUND(AVG(ReviewRating), 1) AS AverageReviewRating
    FROM Review
    GROUP BY TourID
  ) AS review_summary ON review_summary.TourID = t.TourID`;

const tourSelect = buildTourSelect();
const tourDetailsSelect = buildTourSelect({ includeGuide: true });

const parsePositiveId = (value) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= 2147483647 ? id : null;
};

const parseNonNegativeNumber = (value) => {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const parseDuration = (value) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const duration = Number(value);
  return Number.isSafeInteger(duration) && duration <= 2147483647 ? duration : null;
};

const loadDestinationsForTours = async (tourIds) => {
  if (tourIds.length === 0) return new Map();

  const placeholders = tourIds.map(() => '?').join(', ');
  const [rows] = await db.execute(
    `SELECT td.TourID, d.DestName
     FROM TourDestination AS td
     INNER JOIN Destination AS d ON d.DestID = td.DestID
     WHERE td.TourID IN (${placeholders})
     ORDER BY td.TourID, td.VisitOrder, td.DestID`,
    tourIds
  );

  const destinationsByTour = new Map();
  for (const row of rows) {
    if (!destinationsByTour.has(row.TourID)) destinationsByTour.set(row.TourID, []);
    destinationsByTour.get(row.TourID).push(row.DestName);
  }
  return destinationsByTour;
};

const finitePrice = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

const formatTour = (row, destinationsByTour) => {
  const originalPrice = finitePrice(row.TourPrice);
  const percentage = row.DiscountPercentage === null ? null : Number(row.DiscountPercentage);
  const discountIsActive = Number(row.IsDiscountActive) === 1 && originalPrice !== null &&
    Number.isFinite(percentage) && percentage >= 0 && percentage <= 100;
  const queriedFinalPrice = finitePrice(row.DiscountFinalPrice);
  const finalPrice = discountIsActive && queriedFinalPrice !== null && queriedFinalPrice <= originalPrice
    ? queriedFinalPrice
    : originalPrice;

  return {
    tourId: row.TourID,
    tourName: row.TourName,
    duration: row.Duration,
    tourPrice: row.TourPrice === null ? null : Number(row.TourPrice),
    originalPrice,
    discountPercentage: discountIsActive ? percentage : null,
    discountTitle: discountIsActive ? row.DiscountTitle : null,
    finalPrice,
    discount: row.DiscountID === null ? null : {
      discountId: row.DiscountID,
      title: row.DiscountTitle,
      percentage: Number.isFinite(percentage) ? percentage : null,
      startDate: row.DiscountStartDate,
      endDate: row.DiscountEndDate,
      isActive: discountIsActive
    },
    description: row.Description,
    destinations: destinationsByTour.get(row.TourID) || [],
    averageReviewRating: row.AverageReviewRating === null ? null : Number(row.AverageReviewRating),
    reviewCount: Number(row.ReviewCount)
  };
};

const loadGuideLanguages = async (guideId) => {
  const [rows] = await db.execute(
    'SELECT DISTINCT Language FROM GuideLanguage WHERE GuideID = ? AND Language IS NOT NULL ORDER BY Language',
    [guideId]
  );
  const seen = new Set();
  return rows.reduce((languages, row) => {
    const language = typeof row.Language === 'string' ? row.Language.trim() : '';
    const key = language.toLocaleLowerCase();
    if (language && !seen.has(key)) {
      seen.add(key);
      languages.push(language);
    }
    return languages;
  }, []);
};

export const getDestinations = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT
         d.DestID,
         d.DestName,
         d.Region,
         COUNT(DISTINCT td.TourID) AS TourCount
       FROM Destination AS d
       LEFT JOIN TourDestination AS td ON td.DestID = d.DestID
       GROUP BY d.DestID, d.DestName, d.Region
       ORDER BY d.Region, d.DestName, d.DestID`
    );

    return res.json({
      success: true,
      destinations: rows.map((row) => ({
        destId: row.DestID,
        destName: row.DestName,
        region: row.Region,
        tourCount: Number(row.TourCount)
      }))
    });
  } catch (error) {
    return next(error);
  }
};

export const getTours = async (req, res, next) => {
  const query = req.query;
  const clauses = [];
  const parameters = [];

  if (query.destinationId !== undefined && query.destination !== undefined) {
    return res.status(400).json({ success: false, message: 'Use either destinationId or destination, not both.' });
  }

  if (query.destinationId !== undefined) {
    const destinationId = parsePositiveId(query.destinationId);
    if (destinationId === null) {
      return res.status(400).json({ success: false, message: 'destinationId must be a positive integer.' });
    }
    clauses.push(`EXISTS (
      SELECT 1 FROM TourDestination AS filter_td
      WHERE filter_td.TourID = t.TourID AND filter_td.DestID = ?
    )`);
    parameters.push(destinationId);
  } else if (query.destination !== undefined) {
    if (typeof query.destination !== 'string' || query.destination.trim() === '' || query.destination.length > 60) {
      return res.status(400).json({ success: false, message: 'destination must be a destination ID or name.' });
    }
    const destination = query.destination.trim();
    if (/^\d+$/.test(destination)) {
      const destinationId = parsePositiveId(destination);
      if (destinationId === null) {
        return res.status(400).json({ success: false, message: 'destination ID must be a positive integer.' });
      }
      clauses.push(`EXISTS (
        SELECT 1 FROM TourDestination AS filter_td
        WHERE filter_td.TourID = t.TourID AND filter_td.DestID = ?
      )`);
      parameters.push(destinationId);
    } else {
      clauses.push(`EXISTS (
        SELECT 1
        FROM TourDestination AS filter_td
        INNER JOIN Destination AS filter_d ON filter_d.DestID = filter_td.DestID
        WHERE filter_td.TourID = t.TourID AND filter_d.DestName = ?
      )`);
      parameters.push(destination);
    }
  }

  for (const [parameterName, column, parse] of [
    ['minPrice', 't.TourPrice >= ?', parseNonNegativeNumber],
    ['maxPrice', 't.TourPrice <= ?', parseNonNegativeNumber],
    ['duration', 't.Duration = ?', parseDuration]
  ]) {
    if (query[parameterName] === undefined) continue;
    const value = parse(query[parameterName]);
    if (value === null) {
      return res.status(400).json({ success: false, message: `${parameterName} must be a valid non-negative number.` });
    }
    clauses.push(column);
    parameters.push(value);
  }

  if (query.minPrice !== undefined && query.maxPrice !== undefined && Number(query.minPrice) > Number(query.maxPrice)) {
    return res.status(400).json({ success: false, message: 'minPrice cannot be greater than maxPrice.' });
  }

  const whereSql = clauses.length > 0 ? ` WHERE ${clauses.join(' AND ')}` : '';
  try {
    const [rows] = await db.execute(`${tourSelect}${whereSql} ORDER BY t.TourName, t.TourID`, parameters);
    const destinationsByTour = await loadDestinationsForTours(rows.map((row) => row.TourID));
    return res.json({
      success: true,
      tours: rows.map((row) => formatTour(row, destinationsByTour))
    });
  } catch (error) {
    return next(error);
  }
};

export const getTourById = async (req, res, next) => {
  const tourId = parsePositiveId(req.params.tourId);
  if (tourId === null) {
    return res.status(400).json({ success: false, message: 'tourId must be a positive integer.' });
  }

  try {
    const [rows] = await db.execute(`${tourDetailsSelect} WHERE t.TourID = ? LIMIT 1`, [tourId]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Tour not found.' });

    const destinationsByTour = await loadDestinationsForTours([tourId]);
    const row = rows[0];
    const guide = row.JoinedGuideID === null ? null : {
      guideId: row.JoinedGuideID,
      name: row.GuideName,
      phone: row.GuidePhone,
      languages: await loadGuideLanguages(row.JoinedGuideID)
    };

    return res.json({
      success: true,
      tour: { ...formatTour(row, destinationsByTour), guide }
    });
  } catch (error) {
    return next(error);
  }
};
