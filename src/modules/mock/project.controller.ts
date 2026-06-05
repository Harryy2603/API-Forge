import { Request, Response } from 'express';
import Project from './models/Project';
import Endpoint from './models/Endpoint';
import MockData from './models/MockData';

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

  // Route: GET /api/mock/projects/:projectId
  static async getProjectDetails(req: Request, res: Response): Promise<void> {
    try {
      const { projectId } = req.params;
      const userId = (req as any).user.userId;

      // 1. Verify the project exists AND belongs to this user
      const project = await Project.findOne({ _id: projectId, userId });
      if (!project) {
        res.status(404).json({ success: false, error: 'Project not found or unauthorized' });
        return;
      }

      // 2. Fetch all endpoints that belong to this project
      const endpoints = await Endpoint.find({ projectId });

      // 3. Return the combined data
      res.status(200).json({ 
        success: true, 
        project, 
        endpoints 
      });

    } catch (error) {
      console.error('[ProjectController] Fetch Details Error:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch project details' });
    }
  }

  // Route: DELETE /api/mock/projects/:projectId
  static async deleteProject(req: Request, res: Response): Promise<void> {
    try {
      const { projectId } = req.params;
      const userId = (req as any).user.userId;

      // 1. Find and delete the project (ensuring it belongs to this user)
      const project = await Project.findOneAndDelete({ _id: projectId, userId });
      if (!project) {
        res.status(404).json({ success: false, error: 'Project not found' });
        return;
      }

      // 2. Cascade delete: Destroy all endpoints and mock data tied to this project
      await Endpoint.deleteMany({ projectId });
      await MockData.deleteMany({ projectId });

      res.status(200).json({ success: true, message: 'Project deleted successfully' });

    } catch (error) {
      console.error('[ProjectController] Delete Project Error:', error);
      res.status(500).json({ success: false, error: 'Failed to delete project' });
    }
  }
}