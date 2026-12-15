import express from 'express';
import { getStaffDashboard, getStaffResource } from '../controllers/workspaceController.js';
import {
  getStaffBookingById, getStaffBookingFilters, getStaffBookings,
  getStaffReviewById, getStaffReviewFilters, getStaffReviews
} from '../controllers/staffRecordsController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(authenticate, authorizeRoles('Staff'));
router.get('/dashboard', getStaffDashboard);
router.get('/bookings/filters', getStaffBookingFilters);
router.get('/bookings/:bookingId', getStaffBookingById);
router.get('/bookings', getStaffBookings);
router.get('/reviews/filters', getStaffReviewFilters);
router.get('/reviews/:reviewId', getStaffReviewById);
router.get('/reviews', getStaffReviews);
router.get('/:resource', getStaffResource);

export default router;
