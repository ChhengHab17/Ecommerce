import axios from 'axios';
import { Request, Response, NextFunction } from 'express';
import { AuthenticationError } from '@packages/error-handler';
import type { AuthUser } from '../types/express';

// Asks auth-service who the caller is. order-service has no users table
// (users live in auth_db), so it never checks tokens itself.
const requireUser = async (req: Request, _res: Response, next: NextFunction) => {
  const headers: Record<string, string> = {};
  if (req.headers.cookie) headers.cookie = req.headers.cookie;
  if (req.headers.authorization) headers.authorization = req.headers.authorization;
  if (!headers.cookie && !headers.authorization) {
    return next(new AuthenticationError('Please log in first'));
  }

  try {
    const response = await axios.get(`${process.env.AUTH_SERVICE_URL}/api/loggedinUser`, {
      headers,
    });
    const user: AuthUser | undefined = response.data?.data?.user;
    if (!user?.id) {
      return next(new AuthenticationError('Please log in first'));
    }
    req.authUser = user;
    return next();
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      return next(new AuthenticationError('Please log in first'));
    }
    return next(error);
  }
};

export default requireUser;
