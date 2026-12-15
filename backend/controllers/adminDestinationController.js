import db from '../config/db.js';

const MAX_INT = 2147483647;
const DESTINATION_ID_LOCK = `mountainmate_destination_id:${process.env.DB_NAME || 'Tourdb_Final'}`.slice(0, 64);

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const parseDestinationId = (value) => {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 && id <= MAX_INT ? id : null;
};

const parseDestination = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestError(400, 'A destination object is required.');
  }
  if (Object.hasOwn(body, 'destId') || Object.hasOwn(body, 'DestID')) {
    throw new RequestError(400, 'DestID is assigned by the system and cannot be supplied.');
  }

  const destName = typeof body.destName === 'string' ? body.destName.trim() : '';
  const region = typeof body.region === 'string' ? body.region.trim() : '';
  if (!destName) throw new RequestError(400, 'Destination name is required.');
  if ([...destName].length > 60) throw new RequestError(400, 'Destination name must be at most 60 characters.');
  if (!region) throw new RequestError(400, 'Region is required.');
  if ([...region].length > 50) throw new RequestError(400, 'Region must be at most 50 characters.');
  return { destName, region };
};

const formatDestination = (row) => ({
  destId: row.DestID,
  destName: row.DestName,
  region: row.Region,
  tourCount: Number(row.TourCount)
});

const loadDestination = async (executor, destId) => {
  const [rows] = await executor.execute(
    `SELECT d.DestID, d.DestName, d.Region, COUNT(DISTINCT td.TourID) AS TourCount
     FROM Destination AS d
     LEFT JOIN TourDestination AS td ON td.DestID = d.DestID
     WHERE d.DestID = ?
     GROUP BY d.DestID, d.DestName, d.Region`,
    [destId]
  );
  return rows.length ? formatDestination(rows[0]) : null;
};

const respondWithError = (error, res, next) => {
  if (error instanceof RequestError) return res.status(error.status).json({ success: false, message: error.message });
  if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({ success: false, message: 'This destination is linked to existing records and cannot be deleted.' });
  }
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'A destination with conflicting data already exists.' });
  if (['ER_DATA_TOO_LONG', 'ER_TRUNCATED_WRONG_VALUE', 'ER_BAD_NULL_ERROR'].includes(error.code)) {
    return res.status(400).json({ success: false, message: 'Destination values exceed the accepted database format.' });
  }
  return next(error);
};

export const getAdminDestinations = async (req, res, next) => {
  const search = req.query.search;
  if (search !== undefined && (typeof search !== 'string' || [...search.trim()].length > 60)) {
    return res.status(400).json({ success: false, message: 'Search text must be at most 60 characters.' });
  }

  const parameters = [];
  let whereSql = '';
  if (search?.trim()) {
    whereSql = 'WHERE d.DestName LIKE ? OR d.Region LIKE ?';
    parameters.push(`%${search.trim()}%`, `%${search.trim()}%`);
  }

  try {
    const [rows] = await db.execute(
      `SELECT d.DestID, d.DestName, d.Region, COUNT(DISTINCT td.TourID) AS TourCount
       FROM Destination AS d
       LEFT JOIN TourDestination AS td ON td.DestID = d.DestID
       ${whereSql}
       GROUP BY d.DestID, d.DestName, d.Region
       ORDER BY d.Region, d.DestName, d.DestID`,
      parameters
    );
    return res.json({ success: true, resource: 'destinations', items: rows.map(formatDestination) });
  } catch (error) {
    return next(error);
  }
};

export const createAdminDestination = async (req, res, next) => {
  let destination;
  try {
    destination = parseDestination(req.body);
  } catch (error) {
    return respondWithError(error, res, next);
  }

  let connection;
  let lockAcquired = false;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    const [lockRows] = await connection.execute('SELECT GET_LOCK(?, 10) AS acquired', [DESTINATION_ID_LOCK]);
    if (lockRows[0]?.acquired !== 1) throw new RequestError(503, 'Destination creation is busy. Please try again.');
    lockAcquired = true;
    await connection.beginTransaction();
    transactionStarted = true;

    const [idRows] = await connection.execute('SELECT COALESCE(MAX(DestID), 0) + 1 AS nextDestID FROM Destination');
    const destId = Number(idRows[0]?.nextDestID);
    if (!Number.isSafeInteger(destId) || destId < 1 || destId > MAX_INT) throw new RequestError(409, 'Destination ID range is exhausted.');

    await connection.execute(
      'INSERT INTO Destination (DestID, DestName, Region) VALUES (?, ?, ?)',
      [destId, destination.destName, destination.region]
    );
    const created = await loadDestination(connection, destId);
    await connection.commit();
    transactionStarted = false;
    return res.status(201).json({ success: true, message: 'Destination created.', destination: created });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return respondWithError(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      if (lockAcquired) await connection.execute('SELECT RELEASE_LOCK(?)', [DESTINATION_ID_LOCK]).catch(() => {});
      connection.release();
    }
  }
};

export const updateAdminDestination = async (req, res, next) => {
  const destId = parseDestinationId(req.params.destId);
  if (destId === null) return res.status(400).json({ success: false, message: 'destId must be a positive integer.' });

  let destination;
  try {
    destination = parseDestination(req.body);
  } catch (error) {
    return respondWithError(error, res, next);
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [existing] = await connection.execute('SELECT DestID FROM Destination WHERE DestID = ? LIMIT 1 FOR UPDATE', [destId]);
    if (!existing.length) throw new RequestError(404, 'Destination not found.');
    await connection.execute('UPDATE Destination SET DestName = ?, Region = ? WHERE DestID = ?', [destination.destName, destination.region, destId]);
    const updated = await loadDestination(connection, destId);
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Destination updated.', destination: updated });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return respondWithError(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      connection.release();
    }
  }
};

export const deleteAdminDestination = async (req, res, next) => {
  const destId = parseDestinationId(req.params.destId);
  if (destId === null) return res.status(400).json({ success: false, message: 'destId must be a positive integer.' });

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [existing] = await connection.execute('SELECT DestID FROM Destination WHERE DestID = ? LIMIT 1 FOR UPDATE', [destId]);
    if (!existing.length) throw new RequestError(404, 'Destination not found.');
    const [links] = await connection.execute('SELECT COUNT(*) AS tourCount FROM TourDestination WHERE DestID = ?', [destId]);
    const tourCount = Number(links[0]?.tourCount || 0);
    if (tourCount > 0) {
      throw new RequestError(409, `This destination cannot be deleted because it is linked to ${tourCount} tour(s). Existing tour relationships have been preserved.`);
    }

    await connection.execute('DELETE FROM Destination WHERE DestID = ?', [destId]);
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Destination deleted.', destId });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return respondWithError(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      connection.release();
    }
  }
};
