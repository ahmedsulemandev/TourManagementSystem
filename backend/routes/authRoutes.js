import express from 'express';
import { login, registerCustomer } from '../controllers/authController.js';

export const createAuthRouter = ({ loginLimiter, registerLimiter }) => {
  const router = express.Router();

  router.post('/register', registerLimiter, registerCustomer);
  router.post('/login', loginLimiter, login);

  return router;
};
