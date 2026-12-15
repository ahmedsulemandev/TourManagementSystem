import express from 'express';
import { getDestinations, getTourById, getTours } from '../controllers/publicTourController.js';

const router = express.Router();

router.get('/destinations', getDestinations);
router.get('/tours', getTours);
router.get('/tours/:tourId', getTourById);

export default router;
