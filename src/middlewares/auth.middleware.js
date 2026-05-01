import {User} from '../model/user.model.js';
import { ProjectMember } from "../model/projectmember.model.js";
import {apiError} from '../utils/api-error.js';
import {asyncHandler} from '../utils/async-handler.js';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

export const verifyJWT=asyncHandler(async (req, res, next) => {
    const token=req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "");
    if(!token)
    {
        throw new apiError(401, "Unauthorized error");
    }
    try{
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user = await User.findById(decodedToken?._id).select(
          "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
        );
        if (!user) {
            throw new apiError(401, "Invalid access token");
        }
        req.user = user;
        next();
    }
    catch(error){
        throw new apiError(401, "Invalid access token");
    }
})

export const validateProjectPermission=(roles=[])=>{
   return  asyncHandler(async (req, res, next) => {
        const {projectId} = req.params;
        if(!projectId)
        {
            throw new apiError(400, "Project ID is missing");
        }
      const project=  await ProjectMember.findOne({
            project:new mongoose.Types.ObjectId(projectId),
            user:new mongoose.Types.ObjectId(req.user._id),
        })
        if(!project){
          throw new apiError(403, "Project not found");
        }
        const givenRole=project?.role;
        req.user.role=givenRole;
        if(!roles.includes(givenRole))
        {
            throw new apiError(403, "You are not authorized to perform this action");
        }
        next();
    }
)}