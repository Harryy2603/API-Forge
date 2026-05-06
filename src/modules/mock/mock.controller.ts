import { Request, Response } from 'express';
import Project from './models/Project';
import Endpoint from './models/Endpoint';
import MockData from './models/MockData';

export class MockController {
  
  /**
   * Handles GET requests to dynamic mock endpoints
   * Route: GET /api/mock/:projectId/:routePath
   */
  static async handleGet(req: Request, res: Response): Promise<void> {
    try {
      const { projectId, routePath } = req.params;

      // 1. Verify the project exists
      const project = await Project.findById(projectId);
      if (!project) {
        res.status(404).json({ error: 'Project not found' });
        return;
      }

      // 2. Find the endpoint definition
      const endpoint = await Endpoint.findOne({ projectId, routePath });
      if (!endpoint) {
        res.status(404).json({ error: `Endpoint /${routePath} not found in this project` });
        return;
      }

      // 3. Fetch all mock data associated with this endpoint
      const data = await MockData.find({ endpointId: endpoint._id });

      // 4. Extract just the dynamic JSON documents to send back
      const formattedData = data.map(item => item.document);

      res.status(200).json(formattedData);

    } catch (error) {
      console.error('[MockController] GET Error:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  /**
   * Handles POST requests to dynamic mock endpoints
   * Route: POST /api/mock/:projectId/:routePath
   */
  static async handlePost(req: Request, res: Response): Promise<void> {
    try {
      const { projectId, routePath } = req.params;
      const payload = req.body; // The data the user is trying to add

      const endpoint = await Endpoint.findOne({ projectId, routePath });
      if (!endpoint) {
        res.status(404).json({ error: `Endpoint /${routePath} not found` });
        return;
      }

      // In a production app, we would validate 'payload' against 'endpoint.dataSchema' here.
      // For now, we will just save it directly.

      // Save the new data to the database
      const newData = await MockData.create({
        endpointId: endpoint._id,
        projectId: projectId,
        document: payload
      });

      res.status(201).json({
        message: 'Data successfully added',
        data: newData.document
      });

    } catch (error) {
      console.error('[MockController] POST Error:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}