import db from '../config/db.js';

const loadRecentBookings = async () => {
  const [rows] = await db.execute(
    `SELECT
       b.BookingID,
       b.TourID,
       t.TourName,
       DATE_FORMAT(b.BookingDate, '%Y-%m-%d') AS BookingDate,
       b.NumPersons,
       b.Status
     FROM Booking AS b
     INNER JOIN Tour AS t ON t.TourID = b.TourID
     ORDER BY b.BookingDate DESC, b.BookingID DESC
     LIMIT 8`
  );
  return rows.map((row) => ({
    bookingId: row.BookingID,
    tourId: row.TourID,
    tourName: row.TourName,
    bookingDate: row.BookingDate,
    numPersons: row.NumPersons,
    status: row.Status
  }));
};

const loadAdminCounts = async () => {
  const [rows] = await db.execute(
    `SELECT
       (SELECT COUNT(*) FROM Customer) AS customers,
       (SELECT COUNT(*) FROM Staff) AS staff,
       (SELECT COUNT(*) FROM Tour) AS tours,
       (SELECT COUNT(*) FROM Destination) AS destinations,
       (SELECT COUNT(*) FROM Booking) AS bookings,
       (SELECT COUNT(*) FROM Review) AS reviews`
  );
  return Object.fromEntries(Object.entries(rows[0]).map(([key, value]) => [key, Number(value)]));
};

export const getAdminDashboard = async (req, res, next) => {
  try {
    const [counts, recentBookings] = await Promise.all([loadAdminCounts(), loadRecentBookings()]);
    return res.json({ success: true, counts, recentBookings });
  } catch (error) {
    return next(error);
  }
};

export const getStaffDashboard = async (req, res, next) => {
  try {
    const [counts] = await db.execute(
      `SELECT
         (SELECT COUNT(*) FROM Tour) AS tours,
         (SELECT COUNT(*) FROM Booking) AS bookings,
         (SELECT COUNT(*) FROM Booking WHERE Status = ?) AS pendingBookings,
         (SELECT COUNT(*) FROM Review) AS reviews`,
      ['Pending']
    );
    const recentBookings = await loadRecentBookings();
    return res.json({
      success: true,
      counts: Object.fromEntries(Object.entries(counts[0]).map(([key, value]) => [key, Number(value)])),
      recentBookings
    });
  } catch (error) {
    return next(error);
  }
};

const adminLists = Object.freeze({
  tours: `SELECT TourID, TourName, Duration, TourPrice, Description
          FROM Tour ORDER BY TourName, TourID`,
  destinations: `SELECT DestID, DestName, Region
                 FROM Destination ORDER BY Region, DestName, DestID`,
  bookings: `SELECT b.BookingID, b.TourID, t.TourName,
                   DATE_FORMAT(b.BookingDate, '%Y-%m-%d') AS BookingDate,
                   b.NumPersons, b.Status
            FROM Booking AS b
            INNER JOIN Tour AS t ON t.TourID = b.TourID
            ORDER BY b.BookingDate DESC, b.BookingID DESC`,
  customers: `SELECT CustomerID, CustomerName, Email, City
              FROM Customer ORDER BY CustomerName, CustomerID`,
  reviews: `SELECT r.ReviewID, r.TourID, t.TourName, r.ReviewRating, r.Comment,
                   DATE_FORMAT(r.ReviewDate, '%Y-%m-%d') AS ReviewDate
            FROM Review AS r
            INNER JOIN Tour AS t ON t.TourID = r.TourID
            ORDER BY r.ReviewDate DESC, r.ReviewID DESC`
});

const formatResourceItems = (resource, rows) => {
  const formatters = {
    tours: (row) => ({ tourId: row.TourID, tourName: row.TourName, duration: row.Duration, tourPrice: row.TourPrice === null ? null : Number(row.TourPrice), description: row.Description }),
    destinations: (row) => ({ destId: row.DestID, destName: row.DestName, region: row.Region }),
    bookings: (row) => ({ bookingId: row.BookingID, tourId: row.TourID, tourName: row.TourName, bookingDate: row.BookingDate, numPersons: row.NumPersons, status: row.Status }),
    customers: (row) => ({ customerId: row.CustomerID, customerName: row.CustomerName, email: row.Email, city: row.City }),
    reviews: (row) => ({ reviewId: row.ReviewID, tourId: row.TourID, tourName: row.TourName, reviewRating: row.ReviewRating, comment: row.Comment, reviewDate: row.ReviewDate })
  };
  return rows.map(formatters[resource]);
};

export const getAdminResource = async (req, res, next) => {
  const query = adminLists[req.params.resource];
  if (!query) return res.status(404).json({ success: false, message: 'Admin resource not found.' });

  try {
    const [rows] = await db.execute(query);
    return res.json({ success: true, resource: req.params.resource, items: formatResourceItems(req.params.resource, rows) });
  } catch (error) {
    return next(error);
  }
};

export const getStaffResource = async (req, res, next) => {
  if (!['bookings', 'reviews'].includes(req.params.resource)) {
    return res.status(404).json({ success: false, message: 'Staff resource not found.' });
  }

  try {
    const [rows] = req.params.resource === 'bookings'
      ? await db.execute(adminLists.bookings)
      : await db.execute(adminLists.reviews);
    return res.json({ success: true, resource: req.params.resource, items: formatResourceItems(req.params.resource, rows) });
  } catch (error) {
    return next(error);
  }
};
