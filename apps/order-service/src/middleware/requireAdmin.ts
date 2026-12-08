import { Request, Response, NextFunction } from 'express';
import { ForbiddenError } from '@packages/error-handler';

// Use after requireUser, which sets req.authUser.
const requireAdmin = (req: Request, _res: Response, next: NextFunction) => {
  if (req.authUser?.role !== 'admin') {
    return next(new ForbiddenError('Admin access only'));
  }
  return next();
};

export default requireAdmin;
