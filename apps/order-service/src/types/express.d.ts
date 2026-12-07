// The user as auth-service returns it from GET /api/loggedinUser.
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}
