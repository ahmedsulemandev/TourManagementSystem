import jwt from 'jsonwebtoken';

export const createAccessToken = ({ userId, role }) => jwt.sign(
  { role },
  process.env.JWT_SECRET,
  {
    algorithm: 'HS256',
    subject: String(userId),
    expiresIn: process.env.JWT_EXPIRES_IN || '1h'
  }
);

export const validateJwtExpiresIn = (expiresIn = process.env.JWT_EXPIRES_IN || '1h') => {
  const baselineIat = 1_700_000_000;
  try {
    const probe = jwt.sign(
      { iat: baselineIat },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn }
    );
    const claims = jwt.decode(probe);
    if (!Number.isFinite(claims?.exp) || claims.exp <= baselineIat) throw new Error('Invalid duration');
  } catch {
    throw new Error('JWT_EXPIRES_IN must be a valid positive duration, such as "1h".');
  }
};

export const publicUser = ({ UserID, Email, Role }) => ({
  userId: UserID,
  email: Email,
  role: Role
});

export const getBearerToken = (header = '') => {
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1];
};
