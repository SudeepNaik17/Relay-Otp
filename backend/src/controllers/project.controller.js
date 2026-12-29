import crypto from 'crypto';
import projectModel from '../models/project.model.js';
import apiKeyModel from '../models/apiKey.model.js';
import smsDeviceModel from '../models/smsDevice.model.js';

function slugify(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
}
function hashApiKey(apiKey) {
  const pepper = process.env.API_KEY_PEPPER || process.env.DEVICE_KEY_PEPPER || '';
  return crypto.createHmac('sha256', pepper).update(apiKey).digest('hex');
}

/**
 *- METHOD:POST
 *- create project
 */
export const createProject =async(req,res)=>{
    try{
    const userId=req.user?.id || req.user?._id;
    const {name}=req.body;

    if(!name || !name.trim()){
        return res.status(400).json({
            message:'Project name is required'
        })
    }
    const baseSlug=slugify(name);
    let slug=baseSlug;
    const exists= await projectModel.findOne({userId,slug});
    if(exists){
        slug=`${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
    }
    const project = await projectModel.create({
        userId,
        name:name.trim(),
        slug,
        environment:"live",
        isActive:true
    });
    return res.status(201).json({
        message:"Project created Successfully!",
        project
    });
    } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Project slug already exists' });
    }
    return res.status(500).json({ error: 'Failed to create project' });
  }
}

/**
 *- METHOD:GET
 *- list projects
 */
export const listProjects = async (req,res)=>{
    try{
    const userId=req.user?.id || req.user?._id;
    const projects=await projectModel.find({userId,isActive:true});
    if(!projects){
        return res.status(200).json({message:"No projects found!"})
    }
    res.status(200).json({projects});
    }catch(e){
        return res.status(500).json({message:"Failed to fetch projects!"})
    }
}

/**
 * -METHOD:POST
 *- create api key
 */

 export const createApiKey=async (req,res)=>{
    try{
    const userId=req.user?.id || req.user?._id;
    const {projectId}=req.params;
    const name =(req.body?.name || 'default').trim();
    const project = await projectModel.findOne({_id:projectId,userId,isActive:true});
    if(!project){
        return res.status(404).json({
            message:"No project found!"
        })
    }
    const onlineDevice = await smsDeviceModel.findOne({
      userId,
      isOnline: true,
    });
    if(!onlineDevice){
        return res.status(409).json({
            message:"Connect an Android SMS relay device before generating an API key!"
        })
    }
    const secret= crypto.randomBytes(24).toString('hex');
    const rawKey=`rly_live_${secret}`;
    const prefix=rawKey.slice(0,16);
    const keyHash=hashApiKey(rawKey);

    const apiKey= await apiKeyModel.create({
      userId,
      projectId: project._id,
      name,
      prefix,
      keyHash,
      isActive: true,
    })
    return res.status(201).json({
      id: apiKey._id,
      name: apiKey.name,
      prefix: apiKey.prefix,
      apiKey: rawKey,
      createdAt: apiKey.createdAt,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to create API key' });
  }
 }

 export const listApiKeys=async(req,res)=>{
    try{
    const userId=req.user?.id || req.user?._id;
    const {projectId}=req.params;
    const keys=await apiKeyModel.find({projectId,userId}).select("-keyHash").sort({createdAt:-1});
    if(!keys){
        return res.status(404).json({
            message:"No project found!"
        })
    }
    return res.status(200).json({
        apiKeys:keys
    });
} catch {
    return res.status(500).json({ error: 'Failed to fetch API keys' });
  }
 }

 export const revokeApiKey=async(req,res)=>{
    try{
    const userId=req.user?.id || req.user?._id;
    const {projectId,keyId}=req.params;
  const updated = await apiKeyModel.findOneAndUpdate(
      { _id: keyId, projectId, userId, isActive: true },
      { isActive: false, revokedAt: new Date() },
      { returnDocument: 'after' }
    ).select('-keyHash');
    if (!updated) {
      return res.status(404).json({ error: 'API key not found or already revoked' });
    }

    return res.json({ apiKey: updated });
  } catch {
    return res.status(500).json({ error: 'Failed to revoke API key' });
  }
 }

export const updateProject = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id || req.userId;
    const { projectId } = req.params;
    const { name } = req.body || {};

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const baseSlug = slugify(name);
    let slug = baseSlug;
    const conflict = await projectModel.findOne({
      userId,
      slug,
      _id: { $ne: projectId },
    });
    if (conflict) {
      slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
    }

    const updated = await projectModel.findOneAndUpdate(
      { _id: projectId, userId },
      { $set: { name: name.trim(), slug } },
      { returnDocument: 'after' }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Project not found' });
    }

    return res.status(200).json({ project: updated });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Project slug already exists' });
    }
    return res.status(500).json({ error: 'Failed to update project' });
  }
};

export const deleteProject = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id || req.userId;
    const { projectId } = req.params;

    const deleted = await projectModel.findOneAndDelete({ _id: projectId, userId });
    if (!deleted) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await apiKeyModel.deleteMany({ projectId, userId });

    return res.status(200).json({ message: 'Project deleted', id: projectId });
  } catch {
    return res.status(500).json({ error: 'Failed to delete project' });
  }
};

export const deleteApiKey = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id || req.userId;
    const { projectId, keyId } = req.params;

    const deleted = await apiKeyModel.findOneAndDelete({ _id: keyId, projectId, userId });
    if (!deleted) {
      return res.status(404).json({ error: 'API key not found' });
    }

    return res.status(200).json({ message: 'API key deleted', id: keyId });
  } catch {
    return res.status(500).json({ error: 'Failed to delete API key' });
  }
};
