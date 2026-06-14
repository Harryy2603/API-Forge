import { Request, Response } from 'express';
import Project from './models/Project';
import AnalyticsLog from './models/AnalyticsLog';

export class AnalyticsController {
  // Route: GET /api/mock/analytics
  static async getGlobalAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.userId;

      // 1. Get all projects owned by this user
      const projects = await Project.find({ userId }).select('_id name');
      const projectIds = projects.map(p => p._id);

      if (projectIds.length === 0) {
        res.status(200).json({ success: true, data: { totalRequests: 0, avgLatency: 0, errorRate: 0, recentLogs: [] } });
        return;
      }

      // 2. Count total requests
      const totalRequests = await AnalyticsLog.countDocuments({ projectId: { $in: projectIds } });

      // 3. Aggregate Average Latency & Error Rate
      const stats = await AnalyticsLog.aggregate([
        { $match: { projectId: { $in: projectIds } } },
        {
          $group: {
            _id: null,
            avgLatency: { $avg: "$latency" },
            errorCount: { $sum: { $cond: [{ $gte: ["$status", 400] }, 1, 0] } }
          }
        }
      ]);

      const avgLatency = stats.length > 0 ? Math.round(stats[0].avgLatency) : 0;
      const errorCount = stats.length > 0 ? stats[0].errorCount : 0;
      const errorRate = totalRequests > 0 ? ((errorCount / totalRequests) * 100).toFixed(2) : 0;

      // 4. Fetch the 20 most recent logs across all projects
      const recentLogs = await AnalyticsLog.find({ projectId: { $in: projectIds } })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate('projectId', 'name') // Grab the project name to display in the table
        .lean();

      res.status(200).json({
        success: true,
        data: { totalRequests, avgLatency, errorRate, recentLogs }
      });

    } catch (error) {
      console.error('[AnalyticsController] Error:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch analytics' });
    }
  }
}