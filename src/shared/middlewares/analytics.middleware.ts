import { Request, Response, NextFunction } from 'express';
import AnalyticsLog from '../../modules/mock/models/AnalyticsLog';

export const logApiTraffic = (req: Request, res: Response, next: NextFunction) => {
  // 1. Start the stopwatch as soon as the request arrives
  const start = Date.now();

  // 2. Wait for Express to completely finish sending the response to the user
  res.on('finish', () => {
    // 3. Stop the stopwatch
    const latency = Date.now() - start;
    
    // Extract the project ID and clean route path
    const projectId = req.params.projectId;
    const routePath = req.params.routePath || 'unknown';

    // 4. Fire-and-forget database save (Runs in the background!)
    if (projectId) {
      AnalyticsLog.create({
        projectId,
        method: req.method,
        routePath,
        status: res.statusCode,
        latency,
        ip: req.ip || req.socket.remoteAddress || '127.0.0.1'
      }).catch(err => {
        // Silently catch errors so it doesn't crash the server
        console.error('[Analytics] Failed to save log:', err.message);
      });
    }
  });

  // Proceed to the actual Controller (Cache/MongoDB lookup)
  next();
};