import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from './models/User';

export class AuthController {
  
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }

      // 1. Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        res.status(400).json({ error: 'User already exists' });
        return;
      }

      // 2. Hash the password securely
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      // 3. Save to database
      const user = await User.create({ email, passwordHash });

      // 4. Generate JWT
      const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET as string, { expiresIn: '7d' });

      res.status(201).json({ message: 'User registered successfully', token });
    } catch (error) {
      console.error('[AuthController] Register Error:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      // 1. Find user
      const user = await User.findOne({ email });
      if (!user) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }

      // 2. Compare password
      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }

      // 3. Generate JWT
      const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET as string, { expiresIn: '7d' });

      res.status(200).json({ message: 'Login successful', token });
    } catch (error) {
      console.error('[AuthController] Login Error:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  // Route: GET /api/auth/me
  static async getMe(req: Request, res: Response): Promise<void> {
    try {
      // The auth middleware attaches the userId to the request
      const userId = (req as any).user.userId;

      // Find the user, but explicitly EXCLUDE the password hash from the result
      const user = await User.findById(userId).select('-passwordHash');
      
      if (!user) {
        res.status(404).json({ success: false, error: 'User not found' });
        return;
      }

      res.status(200).json({ success: true, user });
    } catch (error) {
      console.error('[AuthController] Get Me Error:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch user profile' });
    }
  }
}