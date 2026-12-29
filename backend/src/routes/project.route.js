import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import {createProject,createApiKey,listProjects
    ,listApiKeys,revokeApiKey
} from '../controllers/project.controller.js';

const projectRoute=Router();
projectRoute.use(requireAuth);

projectRoute.post('/', createProject);
projectRoute.get('/', listProjects);

projectRoute.post('/:projectId/keys', createApiKey);
projectRoute.get('/:projectId/keys', listApiKeys);
projectRoute.delete('/:projectId/keys/:keyId', revokeApiKey);

export default projectRoute;
