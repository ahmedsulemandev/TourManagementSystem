import db from '../config/db.js';

const profileSelect = `SELECT c.CustomerID, c.CustomerName, c.CustomerPhone, c.City, u.Email
  FROM Customer AS c
  INNER JOIN \`User\` AS u ON u.UserID = c.UserID
  WHERE c.UserID = ? AND u.Role = 'Customer'
  LIMIT 1`;

class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const formatProfile = (row) => ({
  customerId: row.CustomerID,
  customerName: row.CustomerName,
  customerPhone: row.CustomerPhone,
  city: row.City,
  email: row.Email
});

const handleError = (error, res, next) => {
  if (error instanceof RequestError) return res.status(error.status).json({ success: false, message: error.message });
  if (['ER_DATA_TOO_LONG', 'ER_TRUNCATED_WRONG_VALUE', 'ER_BAD_NULL_ERROR'].includes(error.code)) {
    return res.status(400).json({ success: false, message: 'One or more profile fields exceed the accepted format.' });
  }
  return next(error);
};

const validateProfile = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new RequestError(400, 'A profile object is required.');
  const editableFields = new Set(['customerName', 'customerPhone', 'city']);
  if (Object.keys(body).some((key) => !editableFields.has(key))) {
    throw new RequestError(400, 'Only customerName, customerPhone, and city can be updated.');
  }

  const name = typeof body.customerName === 'string' ? body.customerName.trim() : '';
  if (!name || [...name].length > 50) throw new RequestError(400, 'Name is required and must be at most 50 characters.');

  const phone = body.customerPhone === undefined || body.customerPhone === null ? '' : body.customerPhone;
  if (typeof phone !== 'string' || [...phone.trim()].length > 20) throw new RequestError(400, 'Phone must be text of at most 20 characters.');

  const city = body.city === undefined || body.city === null ? '' : body.city;
  if (typeof city !== 'string' || [...city.trim()].length > 50) throw new RequestError(400, 'City must be text of at most 50 characters.');

  return { name, phone: phone.trim() || null, city: city.trim() || null };
};

export const getCustomerProfile = async (req, res, next) => {
  try {
    const [rows] = await db.execute(profileSelect, [req.user.userId]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Customer profile not found.' });
    return res.json({ success: true, profile: formatProfile(rows[0]) });
  } catch (error) { return next(error); }
};

export const updateCustomerProfile = async (req, res, next) => {
  let profile;
  try { profile = validateProfile(req.body); }
  catch (error) { return handleError(error, res, next); }

  let connection;
  let transactionStarted = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [existingRows] = await connection.execute(profileSelect + ' FOR UPDATE', [req.user.userId]);
    if (!existingRows.length) throw new RequestError(404, 'Customer profile not found.');

    await connection.execute(
      'UPDATE Customer SET CustomerName = ?, CustomerPhone = ?, City = ? WHERE UserID = ?',
      [profile.name, profile.phone, profile.city, req.user.userId]
    );
    const [updatedRows] = await connection.execute(profileSelect, [req.user.userId]);
    await connection.commit();
    transactionStarted = false;
    return res.json({ success: true, message: 'Profile updated successfully.', profile: formatProfile(updatedRows[0]) });
  } catch (error) {
    if (transactionStarted) await connection.rollback().catch(() => {});
    transactionStarted = false;
    return handleError(error, res, next);
  } finally {
    if (connection) {
      if (transactionStarted) await connection.rollback().catch(() => {});
      connection.release();
    }
  }
};
