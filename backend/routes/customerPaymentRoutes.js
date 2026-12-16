import express from 'express';
import { getCustomerPayments } from '../controllers/customerPaymentController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(authenticate, authorizeRoles('Customer'));
router.get('/payments', getCustomerPayments);

export default router;
