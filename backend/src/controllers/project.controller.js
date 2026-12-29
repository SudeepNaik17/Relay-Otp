import crypto from 'crypto';
import projectModel from '../models/project.model';
import apiKeyModel from '../models/apiKey.model';
import smsDeviceModel from '../models/smsDevice.model';

function slugify(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'project';
}
function hashApiKey(apiKey){
    const pepper=process.env.API_KEY_PEPPER || process.env.DEVICE_KEY_PEPPER;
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
    const project = await Project.create({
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
export const listProject = async (req,res)=>{
    try{
    const userId=req.user?.id || req.user?._id;
    const projects=await projectModel.find({userId,isActive:true});
    if(!projects){
        res.status(200).json({message:"No projects found!"})
    }
    res.status(200).json({projects});
    }catch(e){
        res.status(500).json({message:"Failed to fetch projects!"})
    }
}

/**
 * -METHOD:POST
 *- create project
 */