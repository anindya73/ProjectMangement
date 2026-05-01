import { User } from "../model/user.model.js";
import { Project } from "../model/project.model.js";
import { Task } from "../model/task.model.js";
import { Subtask } from "../model/subtask.model.js";
import { ApiResponse } from "../utils/api-response.js";
import { apiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import mongoose from "mongoose";
import { pipeline } from "nodemailer/lib/xoauth2/index.js";


const getTask = asyncHandler(async (req, res) => {
const {title ,description,assignedTo,status}=req.body
const {projectId}=req.params;
const project=await Project.findById(projectId);
if(!project){
    throw new apiError(404,"Project not found");
}

const task=await Task.find({
    project:new mongoose.Types.ObjectId(projectId),
}).populate("assignedTo","avatar username fullaName")
return res.status(201). json(new ApiResponse(201,task,"Task fetched successfully"))
})
const createTask = asyncHandler(async (req, res) => {
const {title ,description,assignedTo,status}=req.body
const {projectId}=req.params;
const project=await Project.findById(projectId);
if(!project)
{
    throw new apiError(404,"Project not found");
}

const files=req.files||[]
const attachments=files.map((file)=>{
    return {
        url:`${process.env.SERVER_URL}/images/${file.orignalname}`,
        mimetype:file.mimetype,
        size:file.size
    }
    const task=await Task.create({
        title,
        description,
        project:new mongoose.Types.ObjectId(projectId),
        assignedTo:assignedTo? new mongoose.Types.ObjectId(assignedTo):undefined,
        status,
        assignedBy:new mongoose.Types.ObjectId(req.user._id),
        attachments
    })

    return res.status(201). json(new ApiResponse(201,task,"Task crated successfully"))
})

});
const getTasksById = asyncHandler(async (req, res) => {
const {taskId}=req.params
const task=await Task.aggregate([
    {
        $match:{
            _id:new mongoose.Types.ObjectId(taskId)
        }
    },
    {
        $lookup:{
            from:"users",
            localField:"assignedTo",
            foreignField:"_id",
            as:"assignedTo",
            pipeline:[
                {
                    id:1,
                    fullName:1,
                    avatar:1,
                    username:1
                }
            ]
        }
    },
    {
        $lookup:{
            from:"subtasks",
            localField:"_id",
            foreignField:"task",
            as:"subtask",
            pipeline:[
                {
                $lookup:{
                        from:"users",
                        localField:"createdBy",
                        foreignField:"_id",
                        as:"createdBy",
                        pipeline:[
                            {
                                $project:{
                                    _id:1,
                                    fullName:1,
                                    username:1,
                                    avatar:1
                                }
                            }
                        ]
                    }
                },
                {
                    $addFields:{
                        createdBy:{
                            $arrayElemAt:["$createdBy",0]
                        }
                    }
                }
            ]
        } 
    },
    {
        $addFields:{
            assignedTo:{
                $arrayElemAt:["$assignedTo",0]
            }
        }
    }
])
if(!task || task.length===0){
    throw new apiError(404,"Task not found")
}
return res.status(201).json(new ApiResponse(200,task[0],"task fetched successfully"))
});
const updateTask = asyncHandler(async (req, res) => {

});
const deleteTask = asyncHandler(async (req, res) => {

});
const createSubtask = asyncHandler(async (req, res) => {

});
const updateSubtask = asyncHandler(async (req, res) => {

});
const deleteSubtask = asyncHandler(async (req, res) => {

});

export{
    getTask,
    createTask,
    getTasksById,
    updateTask,
    deleteTask,
    createSubtask,
    updateSubtask,
    deleteSubtask
}





