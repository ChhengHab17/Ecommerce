import express, { Router } from 'express';

import {
  forgotPassword,
  getUser,
  loginUser,
  logoutUser,
  refreshToken,
  resetPassword,
  userRegister,
  verifyForgotPasswordOtp,
  verifyUser,
} from '../controller/auth.controller';
import isAuthenticated from '@packages/middleware/isAuthenticated';

const router: Router = express.Router();

router.post('/register', userRegister);
router.post('/verify', verifyUser);
router.post('/login', loginUser);
router.post('/refresh-token', refreshToken);
router.post('/logout', logoutUser);
router.get('/loggedinUser', isAuthenticated, getUser);
router.post('/forgot-password', forgotPassword);
router.post('/verify-forgot-password-user', verifyForgotPasswordOtp);
router.post('/reset-password-user', resetPassword);

export default router;
