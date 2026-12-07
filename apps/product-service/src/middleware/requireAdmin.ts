import axios from 'axios';
import { Request, Response, NextFunction } from 'express';
import { AuthenticationError, ForbiddenError } from '@packages/error-handler';

// Asks auth-service who the caller is, so product-service never verifies tokens itself.
const requireAdmin = async (req: Request, _res: Response, next: NextFunction) => {
  const headers: Record<string, string> = {};
  if (req.headers.cookie) headers.cookie = req.headers.cookie;
  if (req.headers.authorization) headers.authorization = req.headers.authorization;
  if (!headers.cookie && !headers.authorization) {
    return next(new AuthenticationError('Unauthorized'));
  }

  try {
    const response = await axios.get(
      `${process.env.AUTH_SERVICE_URL}/api/loggedinUser`,
      { headers },
    );
    if (response.data?.data?.user?.role !== 'admin') {
      return next(new ForbiddenError('Admin access only'));
    }
    req.role = 'admin';
    return next();
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      return next(new AuthenticationError('Unauthorized'));
    }
    return next(error);
  }
};

export default requireAdmin;
