
import db from '../config/db.js';

export const testDatabase = async (req, res) => {
  try {
    await db.query('SELECT 1');

    res.json({
      success: true,
      message: 'Database connection successful.'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Database connection failed'
    });
  }
};

