import express from 'express';
import { createCustomerReview, getMyReviews } from '../controllers/customerReviewController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(authenticate, authorizeRoles('Customer'));
router.get('/my', getMyReviews);
router.post('/', createCustomerReview);

export default router;
