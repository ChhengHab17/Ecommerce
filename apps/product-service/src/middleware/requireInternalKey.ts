import { timingSafeEqual } from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { AuthenticationError } from '@packages/error-handler';

// Service-to-service guard: the caller must send the shared INTERNAL_API_KEY.
const requireInternalKey = (req: Request, _res: Response, next: NextFunction) => {
  const expected = Buffer.from(process.env.INTERNAL_API_KEY ?? '');
  const given = Buffer.from(req.header('x-internal-api-key') ?? '');
  if (
    expected.length === 0 ||
    given.length !== expected.length ||
    !timingSafeEqual(given, expected)
  ) {
    return next(new AuthenticationError('Invalid internal API key'));
  }
  return next();
};

export default requireInternalKey;
