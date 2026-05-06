import { Request, Response } from 'express';
import { AIService } from './ai.service';
import Project from '../mock/models/Project';
import Endpoint from '../mock/models/Endpoint';
import MockData from '../mock/models/MockData';
import mongoose from 'mongoose';

export class AIController {
  static async generate(req: Request, res: Response): Promise<void> {
    try {
      const { prompt } = req.body;
      
      if (!prompt) {
        res.status(400).json({ success: false, error: 'Prompt is required' });
        return;
      }

      // 1. Call the AI Service
      const aiResponse = await AIService.generateSchema(prompt);
      
      // 2. We now KNOW who the user is because the middleware attached it!
      const userId = (req as any).user.userId;

      // Create a real project assigned to this user
      const project = await Project.create({
        userId: userId,
        name: `Project ${Date.now().toString().slice(-5)}`, // e.g., "Project 49102"
        apiKey: new mongoose.Types.ObjectId().toString()
      });

      // 3. Save the Endpoint Definition to MongoDB
      const endpoint = await Endpoint.create({
        projectId: project._id,
        name: `Generated ${aiResponse.routePath} API`,
        routePath: aiResponse.routePath,
        dataSchema: aiResponse.data[0] // We save the shape of the first item as the schema
      });

      // 4. Save the Seed Data to MongoDB (Loop through the AI's data array)
      const mockDataPromises = aiResponse.data.map((item: any) => {
        return MockData.create({
          endpointId: endpoint._id,
          projectId: project._id,
          document: item
        });
      });
      await Promise.all(mockDataPromises); // Execute all saves in parallel

      // 5. Return success and the live URL details to the user!
      res.status(201).json({
        success: true,
        message: 'API successfully forged!',
        projectDetails: {
          projectId: project._id,
          endpointId: endpoint._id,
          liveUrl: `/api/mock/${project._id}/${aiResponse.routePath}`
        },
        previewData: aiResponse.data
      });

    } catch (error) {
      console.error('[AIController] Error:', error);
      res.status(500).json({ success: false, error: 'Failed to generate schema' });
    }
  }
}