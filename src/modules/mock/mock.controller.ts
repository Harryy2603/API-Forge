import { Request, Response } from 'express';
import Project from './models/Project';
import Endpoint from './models/Endpoint';
import MockData from './models/MockData';
import { redis } from '../../config/redis';

export class MockController {
  
  /**
   * Handles GET requests to dynamic mock endpoints
   * Route: GET /api/mock/:projectId/:routePath
   */
  // ─── GET ROUTE (Fetch Data with Redis Caching) ──────────────────────────────
  static async handleGet(req: Request, res: Response): Promise<void> {
    try {
      // Force TS to treat these as strings
      const projectId = req.params.projectId as string;
      const routePath = req.params.routePath as string;

      // 1. AI-PROOFING: Strip leading slashes
      const cleanPath = routePath.replace(/^\//, '');
      const cacheKey = `mock_data:${projectId}:${cleanPath}`;

      // 2. FAULT-TOLERANT REDIS READ
      let cachedData = null;
      try {
        if (redis.status === 'ready') {
          cachedData = await redis.get(cacheKey);
        }
      } catch (cacheErr) {
        console.warn('[Redis] Cache read failed, falling back to MongoDB');
      }

      if (cachedData) {
        res.setHeader('X-Cache', 'HIT');
        res.status(200).json(JSON.parse(cachedData));
        return;
      }

      // 3. CACHE MISS / FALLBACK
      // Step A: We MUST find the endpoint first!
      const endpoint = await Endpoint.findOne({ 
        projectId, 
        routePath: { $in: [cleanPath, `/${cleanPath}`] } 
      });

      if (!endpoint) {
        res.status(404).json({ error: 'Endpoint not found in this project' });
        return;
      }

      // Step B: Now find the actual mock data using the endpoint's ID
      const mockData = await MockData.findOne({ endpointId: endpoint._id });

      // Step C: If no data has been POSTed yet, return an empty array. 
      // Otherwise, return the 'document' field where we stored it!
      const responseData = mockData ? mockData.document : [];

      // 4. FAULT-TOLERANT REDIS SAVE
      try {
        if (redis.status === 'ready') {
          await redis.set(cacheKey, JSON.stringify(responseData), 'EX', 3600);
        }
      } catch (cacheErr) {
        // Silently ignore
      }

      res.setHeader('X-Cache', 'MISS');
      res.status(200).json(responseData);

    } catch (error) {
      console.error('[MockController] GET Error:', error);
      res.status(500).json({ error: 'Failed to process GET request' });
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