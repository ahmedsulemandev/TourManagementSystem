import express from 'express';
import { getCustomerProfile, updateCustomerProfile } from '../controllers/profileController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(authenticate, authorizeRoles('Customer'));
router.get('/', getCustomerProfile);
router.put('/', updateCustomerProfile);

export default router;
