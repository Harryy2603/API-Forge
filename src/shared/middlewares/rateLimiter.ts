import rateLimit from 'express-rate-limit';

// 1. General Limiter for standard API routes (Dashboard, etc.)
export const standardLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  message: { error: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true, 
  legacyHeaders: false,
});

// 2. Strict Limiter for AI Generation (Protect your Gemini Key!)
export const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Only 10 AI generations per hour per IP
  message: { error: 'AI generation limit reached. Please try again in an hour.' },
  standardHeaders: true,
  legacyHeaders: false,
});