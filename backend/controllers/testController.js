
import db from '../config/db.js';

export const testDatabase = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT DATABASE() AS databaseName'
    );

    res.json({
      success: true,
      database: rows[0].databaseName
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Database connection failed'
    });
  }
};

