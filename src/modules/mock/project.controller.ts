import { Request, Response } from 'express';
import Project from './models/Project';
import Endpoint from './models/Endpoint';

export class ProjectController {
  
  // Route: GET /api/mock/projects
  static async getUserProjects(req: Request, res: Response): Promise<void> {
    try {
      // The auth middleware attached this user object!
      const userId = (req as any).user.userId;

      // 1. Find all projects belonging to this user, newest first
      const projects = await Project.find({ userId }).sort({ createdAt: -1 });

      // 2. We need to know how many endpoints each project has for the UI badges.
      // We use Promise.all to fetch these counts in parallel for blazing speed.
      const projectsWithStats = await Promise.all(
        projects.map(async (project) => {
          const endpointCount = await Endpoint.countDocuments({ projectId: project._id });
          return {
            ...project.toObject(),
            endpointCount
          };
        })
      );

      res.status(200).json({ success: true, data: projectsWithStats });

    } catch (error) {
      console.error('[ProjectController] Fetch Projects Error:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch projects' });
    }
  }
}