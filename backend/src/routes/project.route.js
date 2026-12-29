import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import {
  createProject,
  updateProject,
  deleteProject,
  createApiKey,
  listProjects,
  listApiKeys,
  revokeApiKey,
  deleteApiKey,
} from '../controllers/project.controller.js';

const projectRoute = Router();
projectRoute.use(requireAuth);

projectRoute.post('/', createProject);
projectRoute.get('/', listProjects);
projectRoute.patch('/:projectId', updateProject);
projectRoute.delete('/:projectId', deleteProject);

projectRoute.post('/:projectId/keys', createApiKey);
projectRoute.get('/:projectId/keys', listApiKeys);
projectRoute.delete('/:projectId/keys/:keyId', revokeApiKey);
projectRoute.delete('/:projectId/keys/:keyId/permanent', deleteApiKey);

export default projectRoute;
