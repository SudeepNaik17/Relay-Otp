import User from '../models/User.model.js';
import jwt from 'jsonwebtoken';
import { getGoogleClient } from '../config/google.config.js';


const setAuthCookie=async(res,userID)=>{
const token =jwt.sign({userID},process.env.JWT_SECRET,{
    expiresIn:'7d'
});
res.cookie("token",token,{
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
});
return token;
}

/**
 * -  METHOD:  POST
 * - ENDPOINT: /api/user/register
 */

export async function register(req,res){
    try{
    const {name,email,password}=req.body;

    if(!name || !email || !password){
        return res.status(400).json({
            message:"All fields are required!"
        })
    }
    const normalizedEmail = email.toLowerCase().trim();
    const isAlreadyExists=await User.findOne({email:normalizedEmail});

    if(isAlreadyExists){
        return res.status(409).json({
            message:"User already exists!"
        })
    }
    const user=await User.create({
        name: name.trim(),
        email:normalizedEmail,
        passwordHash:password,
        isVerified:true
    });
    await setAuthCookie(res,user._id)

    return res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified,
      },
    });
}
catch(err){
    console.error('REGISTER_ERROR:', err);
    return res.status(500).json({ message: 'Registration failed' });
}
}