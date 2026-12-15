import express from 'express';
import { createBooking, getMyBookingSummary, getMyBookings } from '../controllers/bookingController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();
const customerOnly = [authenticate, authorizeRoles('Customer')];

router.post('/', ...customerOnly, createBooking);
router.get('/my/summary', ...customerOnly, getMyBookingSummary);
router.get('/my', ...customerOnly, getMyBookings);

export default router;
