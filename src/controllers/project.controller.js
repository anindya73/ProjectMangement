import { User } from "../model/user.model.js";
import { Project } from "../model/project.model.js";
import {ProjectMember} from "../model/projectmember.model.js";
//import { UserRoles, AvailableUserRoles } from "../constants/userRoles.js";
import { ApiResponse } from "../utils/api-response.js";
import { apiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";

const getProjects = asyncHandler(async (req, res) => {
const projects = await Project.aggregate([
    {
        $match: {
            user: new mongoose.Types.ObjectId(req.user._id)
        },
    },
    {
        $lookup: {
            from:"projects",
            localField:"projects",
            foreignField:"_id",
            as:"projects",
            pipeline:[
                {
                    $lookup:{
                        from:"projectmembers",
                        localField:"_id",
                        foreignField:"project",
                        as:"projectmembers",
                    }
                },
                {
                    $addFields:{
                        members:{
                            $size:"$projectmembers"
                        }
                    }
                }
            ]
        }
    },
    {
        $unwind:"$project"
    },
    {
        $project:{
            project:{
                _id:1,
                name:1,
                description:1,
                members:1,
                createdAt:1,
                createdBy:1,
            },
            role:1,
            _id:0
        }
    }
]    
)
return res.status(200).json(new ApiResponse(200, projects, "Projects fetched successfully"));
});

const getProjectById = asyncHandler(async (req, res) => {
const {projectId}=req.params;
const project=await Project.findById(projectId)
if(!project)
{
    throw new apiError(404,"Project not found"); 
}
return res.status(201).json(new ApiResponse(200, project, "Project found successfully"));
})
const createProject = asyncHandler(async (req, res) => {
const { name, description } = req.body;
const project = await Project.create({
    name,
    description,
    createdBy: new mongoose.Types.ObjectId(req.user._id)
});
await projectMember.create({
   
    user: new mongoose.Types.ObjectId(req.user._id),
    project: new mongoose.Types.ObjectId(project._id),
   role:UserRoles.ADMIN
})
res.status(201).json(new ApiResponse(201, project, "Project created successfully"));
})
const updateProject = asyncHandler(async (req, res) => {
const { name, description } = req.body;
const{projectId} = req.params;
const project = await Project.findByIdAndUpdate(
    projectId,
    { name, description },
    { new: true }
)
if(!project){
    throw new apiError(404, "Project not found");
}
return res
.status(200).json(new ApiResponse(200, project, "Project updated successfully"));
})
const deleteProject = asyncHandler(async (req, res) => {
const {projectId} = req.params;
const project = await Project.findByIdAndDelete(projectId);
if(!project){
    throw new apiError(404, "Project not found");
}return res.status(200).json(new ApiResponse(200, null, "Project deleted successfully"));
})
const addMemberToProject = asyncHandler(async (req, res) => {
const {email, role} = req.body;
const {projectId} = req.params;
const user = await User.findOne({email});
if(!user){
    throw new apiError(404, "User not found");
}
await projectMember.findOneAndUpdate(
    {
        project: new mongoose.Types.ObjectId(projectId),
        user: new mongoose.Types.ObjectId(user._id)
    },
    {  
        project: new mongoose.Types.ObjectId(projectId),
        user: new mongoose.Types.ObjectId(user._id),
        role: role
    },
    {
        upsert: true,
        new: true
    }
)
return res.status(200).json(new ApiResponse(200, {}, "Member added to project successfully"));
})
const getProjectMembers = asyncHandler(async (req, res) => {
const {projectId} = req.params;
const project=await Project.findById(projectId);
if(!project){
    throw new apiError(404, "Project not found");
}
const projectMembers = await ProjectMember.aggregate([
    {
        $match:{
            project: new mongoose.Types.ObjectId(projectId)
        }
    },
    {
        $lookup:{
            from: "users",
            localField: "user",
            foreignField: "_id",
            as: "user",
            pipeline:[
                {
                    $project:{
                        _id:1,
                        username:1,
                        fullName:1,
                        avatar:1
                    }
                }
            ]
        }
    },
    {
        $addFields:{
            $user:{
                $arrayElemAt:["$user",0]
            }
        }
    },
    {
        $project:{
            user:1,
            project:1,
            role:1,
            createdAt:1,
            updatedAt:1,
             _id:0,
        }
    }
])
return res.status(200).json(new ApiResponse(200, projectMembers, "Project members fetched successfully"));
})
const updateMemberRole = asyncHandler(async (req, res) => {
const {projectId, userId} = req.params;
const {newRole} = req.body;
if(!AvailableUserRoles.includes(newRole)){
    throw new apiError(400, "Invalid role");
}
let projectMember = await ProjectMember.findOne({
    project: new mongoose.Types.ObjectId(projectId),
    user: new mongoose.Types.ObjectId(userId)
})
if(!projectMember){
    throw new apiError(404, "Project member not found");
}
projectMember=await ProjectMember.findByIdAndUpdate(
    projectMember._id,
    {role: newRole},
    {new: true}
)
if(!projectMember){
    throw new apiError(404, "Project member not found");
}
return res.status(200).json(new ApiResponse(200, projectMember, "Project member role updated successfully"));
})
const deleteMember= asyncHandler(async (req, res) => {
const { projectId, userId } = req.params;


let projectMember = await ProjectMember.findOne({
  project: new mongoose.Types.ObjectId(projectId),
  user: new mongoose.Types.ObjectId(userId),
});
if (!projectMember) {
  throw new apiError(404, "Project member not found");
}
projectMember = await ProjectMember.findByIdAndUpdate(
  projectMember._id,
  
);
if (!projectMember) {
  throw new apiError(404, "Project member not found");
}
return res
  .status(200)
  .json(
    new ApiResponse(
      200,
      projectMember,
      "Project member role deleted successfully",
    ),
  );
})

export {
    getProjects,
    getProjectById,
    createProject,
    updateProject,
    deleteProject,
    addMemberToProject,
    getProjectMembers,
    updateMemberRole,
    deleteMember
}

