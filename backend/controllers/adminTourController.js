import db from '../config/db.js';

const MAX_INT = 2147483647;
const MAX_TOUR_PRICE = 99999999.99;
const TOUR_ID_LOCK = `mountainmate_tour_id:${process.env.DB_NAME || 'Tourdb_Final'}`.slice(0, 64);

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const parseTourId = (value) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_INT ? id : null;
};

const parseTourPayload = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestError(400, 'A tour object is required.');
  }
  if (Object.hasOwn(body, 'tourId') || Object.hasOwn(body, 'TourID')) {
    throw new RequestError(400, 'TourID is assigned by the system and cannot be supplied.');
  }

  const tourName = typeof body.tourName === 'string' ? body.tourName.trim() : '';
  if (!tourName || [...tourName].length > 60) {
    throw new RequestError(400, 'Tour name is required and must be at most 60 characters.');
  }

  let duration = null;
  if (body.duration !== undefined && body.duration !== null && body.duration !== '') {
    if (!(typeof body.duration === 'number' && Number.isSafeInteger(body.duration) && body.duration >= 0 && body.duration <= MAX_INT)) {
      throw new RequestError(400, 'Duration must be a non-negative whole number or null.');
    }
    duration = body.duration;
  }

  let tourPrice = null;
  if (body.tourPrice !== undefined && body.tourPrice !== null && body.tourPrice !== '') {
    const priceText = typeof body.tourPrice === 'number' ? String(body.tourPrice) : '';
    if (!/^\d+(?:\.\d{1,2})?$/.test(priceText)) {
      throw new RequestError(400, 'Tour price must be a non-negative amount with up to two decimal places, or null.');
    }
    tourPrice = Number(priceText);
    if (!Number.isFinite(tourPrice) || tourPrice > MAX_TOUR_PRICE) {
      throw new RequestError(400, 'Tour price is outside the supported database range.');
    }
  }

  let description = null;
  if (body.description !== undefined && body.description !== null && body.description !== '') {
    if (typeof body.description !== 'string' || Buffer.byteLength(body.description, 'utf8') > 65535) {
      throw new RequestError(400, 'Description must be text within the database field limit.');
    }
    description = body.description.trim() || null;
  }

  const foreignKeys = {};
  for (const field of ['guideId', 'hotelId', 'vehicleId', 'discountId']) {
    const value = body[field];
    if (value === undefined || value === null || value === '') {
      foreignKeys[field] = null;
    } else if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= MAX_INT) {
      foreignKeys[field] = value;
    } else {
      throw new RequestError(400, `${field} must be a positive integer or null.`);
    }
  }

  if (!Array.isArray(body.destinations) || body.destinations.length > 100) {
    throw new RequestError(400, 'Destinations must be an array with no more than 100 entries.');
  }
  const destinations = [];
  const destinationIds = new Set();
  const visitOrders = new Set();
  for (const entry of body.destinations) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry) ||
        typeof entry.destId !== 'number' || !Number.isSafeInteger(entry.destId) || entry.destId < 1 || entry.destId > MAX_INT ||
        typeof entry.visitOrder !== 'number' || !Number.isSafeInteger(entry.visitOrder) || entry.visitOrder < 1 || entry.visitOrder > body.destinations.length) {
      throw new RequestError(400, 'Each destination needs a valid DestID and a visit order from 1 through the number of destinations.');
    }
    if (destinationIds.has(entry.destId)) throw new RequestError(400, 'A destination may appear only once in a tour.');
    if (visitOrders.has(entry.visitOrder)) throw new RequestError(400, 'Destination visit orders must be unique.');
    destinationIds.add(entry.destId);
    visitOrders.add(entry.visitOrder);
    destinations.push({ destId: entry.destId, visitOrder: entry.visitOrder });
  }

  return {
    tourName,
    duration,
    tourPrice,
    description,
    ...foreignKeys,
    destinations: destinations.sort((left, right) => left.visitOrder - right.visitOrder)
  };
};

const validateRelatedRecords = async (connection, tour) => {
  const foreignKeyQueries = {
    guideId: 'SELECT GuideID AS recordId FROM Guide WHERE GuideID = ? LIMIT 1',
    hotelId: 'SELECT HotelID AS recordId FROM Hotel WHERE HotelID = ? LIMIT 1',
    vehicleId: 'SELECT VehicleID AS recordId FROM Vehicle WHERE VehicleID = ? LIMIT 1',
    discountId: 'SELECT DiscountID AS recordId FROM Discount WHERE DiscountID = ? LIMIT 1'
  };
  for (const [field, query] of Object.entries(foreignKeyQueries)) {
    if (tour[field] === null) continue;
    const [rows] = await connection.execute(query, [tour[field]]);
    if (!rows.length) throw new RequestError(400, `The selected ${field.replace('Id', '')} does not exist.`);
  }

  if (tour.destinations.length === 0) return;
  const placeholders = tour.destinations.map(() => '?').join(', ');
  const ids = tour.destinations.map(({ destId }) => destId);
  const [rows] = await connection.execute(
    `SELECT DestID FROM Destination WHERE DestID IN (${placeholders})`,
    ids
  );
  const existingIds = new Set(rows.map(({ DestID }) => Number(DestID)));
  if (ids.some((id) => !existingIds.has(id))) {
    throw new RequestError(400, 'One or more selected destinations do not exist.');
  }
};

const adminTourSelect = `
  SELECT
    t.TourID, t.TourName, t.Duration, t.TourPrice, t.Description,
    t.GuideID, g.GuideName,
    t.HotelID, h.HotelName,
    t.VehicleID, v.VehicleType,
    t.DiscountID, dsc.DiscountTitle,
    td.DestID, dest.DestName, td.VisitOrder
  FROM Tour AS t
  LEFT JOIN Guide AS g ON g.GuideID = t.GuideID
  LEFT JOIN Hotel AS h ON h.HotelID = t.HotelID
  LEFT JOIN Vehicle AS v ON v.VehicleID = t.VehicleID
  LEFT JOIN Discount AS dsc ON dsc.DiscountID = t.DiscountID
  LEFT JOIN TourDestination AS td ON td.TourID = t.TourID
  LEFT JOIN Destination AS dest ON dest.DestID = td.DestID`;

const formatAdminTours = (rows) => {
  const tours = new Map();
  for (const row of rows) {
    if (!tours.has(row.TourID)) {
      tours.set(row.TourID, {
        tourId: row.TourID,
        tourName: row.TourName,
        duration: row.Duration,
        tourPrice: row.TourPrice === null ? null : Number(row.TourPrice),
        description: row.Description,
        guideId: row.GuideID,
        guideName: row.GuideName,
        hotelId: row.HotelID,
        hotelName: row.HotelName,
        vehicleId: row.VehicleID,
        vehicleType: row.VehicleType,
        discountId: row.DiscountID,
        discountTitle: row.DiscountTitle,
        destinations: []
      });
    }
    if (row.DestID !== null) {
      tours.get(row.TourID).destinations.push({
        destId: row.DestID,
        destName: row.DestName,
        visitOrder: row.VisitOrder
      });
    }
  }
  return [...tours.values()];
};

const loadAdminTours = async (executor, whereSql = '', parameters = [], orderSql = 'ORDER BY t.TourName, t.TourID, td.VisitOrder, td.DestID') => {
  const [rows] = await executor.execute(`${adminTourSelect}${whereSql} ${orderSql}`, parameters);
  return formatAdminTours(rows);
};

const loadAdminTourById = async (executor, tourId) => {
  const tours = await loadAdminTours(executor, ' WHERE t.TourID = ?', [tourId], 'ORDER BY td.VisitOrder, td.DestID');
  return tours[0] || null;
};

const parseOptionalPriceFilter = (value, label) => {
  if (value === undefined) return null;
  if (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(value.trim())) {
    throw new RequestError(400, `${label} must be a non-negative amount with up to two decimal places.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed > MAX_TOUR_PRICE) throw new RequestError(400, `${label} is outside the supported database range.`);
  return parsed;
};

const parseOptionalIntegerFilter = (value, label) => {
  if (value === undefined) return null;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new RequestError(400, `${label} must be a non-negative whole number.`);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > MAX_INT) throw new RequestError(400, `${label} is outside the supported database range.`);
  return parsed;
};

export const getAdminTours = async (req, res, next) => {
  try {
    const clauses = [];
    const parameters = [];
    const search = req.query.search;
    if (search !== undefined) {
      if (typeof search !== 'string' || [...search.trim()].length > 60) throw new RequestError(400, 'Search text must be at most 60 characters.');
      if (search.trim()) {
        clauses.push('t.TourName LIKE ?');
        parameters.push(`%${search.trim()}%`);
      }
    }

    const destinationId = parseOptionalIntegerFilter(req.query.destinationId, 'destinationId');
    if (destinationId !== null) {
      if (destinationId < 1) throw new RequestError(400, 'destinationId must be a positive integer.');
      clauses.push('EXISTS (SELECT 1 FROM TourDestination AS filter_td WHERE filter_td.TourID = t.TourID AND filter_td.DestID = ?)');
      parameters.push(destinationId);
    }
    const minPrice = parseOptionalPriceFilter(req.query.minPrice, 'minPrice');
    const maxPrice = parseOptionalPriceFilter(req.query.maxPrice, 'maxPrice');
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) throw new RequestError(400, 'minPrice cannot be greater than maxPrice.');
    if (minPrice !== null) { clauses.push('t.TourPrice >= ?'); parameters.push(minPrice); }
    if (maxPrice !== null) { clauses.push('t.TourPrice <= ?'); parameters.push(maxPrice); }
    const duration = parseOptionalIntegerFilter(req.query.duration, 'duration');
    if (duration !== null) { clauses.push('t.Duration = ?'); parameters.push(duration); }

    const whereSql = clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '';
    const tours = await loadAdminTours(db, whereSql, parameters);
    return res.json({ success: true, resource: 'tours', items: tours });
  } catch (error) {
    return handleKnownOrNext(error, res, next);
  }
};

export const getTourLookups = async (req, res, next) => {
  try {
    const [destinations, guides, hotels, vehicles, discounts] = await Promise.all([
      db.execute('SELECT DestID, DestName, Region FROM Destination ORDER BY DestName, DestID'),
      db.execute('SELECT GuideID, GuideName FROM Guide ORDER BY GuideName, GuideID'),
      db.execute('SELECT HotelID, HotelName, City FROM Hotel ORDER BY HotelName, HotelID'),
      db.execute('SELECT VehicleID, VehicleType FROM Vehicle ORDER BY VehicleType, VehicleID'),
      db.execute('SELECT DiscountID, DiscountTitle, Percentage FROM Discount ORDER BY DiscountTitle, DiscountID')
    ]);
    return res.json({
      success: true,
      lookups: {
        destinations: destinations[0].map((row) => ({ destId: row.DestID, destName: row.DestName, region: row.Region })),
        guides: guides[0].map((row) => ({ guideId: row.GuideID, guideName: row.GuideName })),
        hotels: hotels[0].map((row) => ({ hotelId: row.HotelID, hotelName: row.HotelName, city: row.City })),
        vehicles: vehicles[0].map((row) => ({ vehicleId: row.VehicleID, vehicleType: row.VehicleType })),
        discounts: discounts[0].map((row) => ({ discountId: row.DiscountID, discountTitle: row.DiscountTitle, percentage: row.Percentage === null ? null : Number(row.Percentage) }))
      }
    });
  } catch (error) {
    return next(error);
  }
};

export const createAdminTour = async (req, res, next) => {
  let tour;
  try {
    tour = parseTourPayload(req.body);
  } catch (error) {
    return handleKnownOrNext(error, res, next);
  }

  let connection;
  let lockAcquired = false;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    const [lockRows] = await connection.execute('SELECT GET_LOCK(?, 10) AS acquired', [TOUR_ID_LOCK]);
    if (lockRows[0]?.acquired !== 1) throw new RequestError(503, 'Tour creation is busy. Please try again.');
    lockAcquired = true;
    await connection.beginTransaction();
    transactionStarted = true;

    await validateRelatedRecords(connection, tour);
    const [idRows] = await connection.execute('SELECT COALESCE(MAX(TourID), 0) + 1 AS nextTourID FROM Tour');
    const tourId = Number(idRows[0]?.nextTourID);
    if (!Number.isSafeInteger(tourId) || tourId < 1 || tourId > MAX_INT) throw new RequestError(409, 'Tour ID range is exhausted.');

    await connection.execute(
      `INSERT INTO Tour (TourID, TourName, Duration, TourPrice, Description, GuideID, HotelID, VehicleID, DiscountID)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [tourId, tour.tourName, tour.duration, tour.tourPrice, tour.description, tour.guideId, tour.hotelId, tour.vehicleId, tour.discountId]
    );
    await insertTourDestinations(connection, tourId, tour.destinations);
    const createdTour = await loadAdminTourById(connection, tourId);
    await connection.commit();
    transactionStarted = false;
    return res.status(201).json({ success: true, message: 'Tour created.', tour: createdTour });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return handleKnownOrNext(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      if (lockAcquired) await connection.execute('SELECT RELEASE_LOCK(?)', [TOUR_ID_LOCK]).catch(() => {});
      connection.release();
    }
  }
};

const insertTourDestinations = async (connection, tourId, destinations) => {
  for (const { destId, visitOrder } of destinations) {
    await connection.execute(
      'INSERT INTO TourDestination (TourID, DestID, VisitOrder) VALUES (?, ?, ?)',
      [tourId, destId, visitOrder]
    );
  }
};

export const updateAdminTour = async (req, res, next) => {
  const tourId = parseTourId(req.params.tourId);
  if (tourId === null) return res.status(400).json({ success: false, message: 'tourId must be a positive integer.' });

  let tour;
  try {
    tour = parseTourPayload(req.body);
  } catch (error) {
    return handleKnownOrNext(error, res, next);
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [existingRows] = await connection.execute('SELECT TourID FROM Tour WHERE TourID = ? LIMIT 1', [tourId]);
    if (!existingRows.length) throw new RequestError(404, 'Tour not found.');
    await validateRelatedRecords(connection, tour);
    await connection.execute(
      `UPDATE Tour
       SET TourName = ?, Duration = ?, TourPrice = ?, Description = ?, GuideID = ?, HotelID = ?, VehicleID = ?, DiscountID = ?
       WHERE TourID = ?`,
      [tour.tourName, tour.duration, tour.tourPrice, tour.description, tour.guideId, tour.hotelId, tour.vehicleId, tour.discountId, tourId]
    );
    await connection.execute('DELETE FROM TourDestination WHERE TourID = ?', [tourId]);
    await insertTourDestinations(connection, tourId, tour.destinations);
    const updatedTour = await loadAdminTourById(connection, tourId);
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Tour updated.', tour: updatedTour });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return handleKnownOrNext(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      connection.release();
    }
  }
};

export const deleteAdminTour = async (req, res, next) => {
  const tourId = parseTourId(req.params.tourId);
  if (tourId === null) return res.status(400).json({ success: false, message: 'tourId must be a positive integer.' });

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [existingRows] = await connection.execute('SELECT TourID FROM Tour WHERE TourID = ? LIMIT 1 FOR UPDATE', [tourId]);
    if (!existingRows.length) throw new RequestError(404, 'Tour not found.');
    const [bookingCounts] = await connection.execute('SELECT COUNT(*) AS count FROM Booking WHERE TourID = ?', [tourId]);
    const [reviewCounts] = await connection.execute('SELECT COUNT(*) AS count FROM Review WHERE TourID = ?', [tourId]);
    const bookings = Number(bookingCounts[0].count);
    const reviews = Number(reviewCounts[0].count);
    if (bookings > 0 || reviews > 0) {
      throw new RequestError(409, `This tour cannot be deleted because it has ${bookings} booking(s) and ${reviews} review(s). Existing history has been preserved.`);
    }

    await connection.execute('DELETE FROM TourDestination WHERE TourID = ?', [tourId]);
    await connection.execute('DELETE FROM Tour WHERE TourID = ?', [tourId]);
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Tour deleted.', tourId });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({ success: false, message: 'This tour is referenced by existing records and cannot be deleted.' });
    }
    return handleKnownOrNext(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      connection.release();
    }
  }
};

const handleKnownOrNext = (error, res, next) => {
  if (error instanceof RequestError) return res.status(error.status).json({ success: false, message: error.message });
  if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.code === 'ER_NO_REFERENCED_ROW') {
    return res.status(400).json({ success: false, message: 'One or more selected related records do not exist.' });
  }
  if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED' || error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, message: 'The requested change conflicts with existing records.' });
  }
  if (['ER_DATA_TOO_LONG', 'ER_TRUNCATED_WRONG_VALUE', 'ER_WARN_DATA_OUT_OF_RANGE', 'ER_BAD_NULL_ERROR'].includes(error.code)) {
    return res.status(400).json({ success: false, message: 'One or more tour values are outside the accepted database format.' });
  }
  return next(error);
};
