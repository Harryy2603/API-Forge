import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extend the Express Request to include our user payload
export interface AuthRequest extends Request {
  user?: { userId: string };
}

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    // 1. Extract token from the "Authorization" header
    // Format expected: "Bearer eyJhbGciOiJIUzI1..."
    const authHeader = req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'Authentication required. No token provided.' });
      return;
    }

    const token = authHeader.replace('Bearer ', '');

    // 2. Verify and decode the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { userId: string };

    // 3. Attach the decoded user ID to the request object
    req.user = decoded;

    // 4. Pass control to the next function (the controller)
    next();
  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid or expired token.' });
  }
};