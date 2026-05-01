import { body } from "express-validator";
import {AvailableUserRole} from "../utils/constant.js";
const userRegisterValidator = () => {
  return [
    body("email")
      .trim()
      .notEmpty()
      .withMessage("Email is required")
      .isEmail()
      .withMessage("Invalid email format"),
    body("username")
      .trim()
      .notEmpty()
      .withMessage("Username is required")
      .isLowercase()
      .withMessage("Username must be in lowercase")
      .isLength({ min: 3 })
      .withMessage("Username must be at least 3 characters long"),
    body("password")
      .trim()
      .notEmpty()
      .withMessage("Password is required")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters long"),
    body("fullName").optional().trim(),
  ];
};
const userLoginValidator = () => {
  return [
    body("email").optional().isEmail().withMessage("Invalid email format"),
    body("password").notEmpty().withMessage("Password is required"),
  ];
};
const userChangeCurrentPasswordValidator = () => {
  return [
    body("oldPassword").isEmpty().withMessage("Old password is required"),
    body("newPassword").isEmpty().withMessage("New password is required"),
  ];
};
const userForgotPasswordValidator = () => {
  return [
    body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format"),
  ]
}
const userResetForgotPasswordValidator = () => {
  return[ body("newPassword").notEmpty().withMessage("New password is required") ]
}
const createProjectValidator = () => {
  return [
    body("name").notEmpty().withMessage("Project name is required"),
    body("description").optional().trim(),
  ]
}
const addMemberToProjectValidator = () => {
  return[
    body("email").notEmpty().withMessage("Email is required").isEmail().withMessage("Invalid email format"),
    body("role").notEmpty().withMessage("Role is required").isIn(AvailableUserRole).withMessage("Invalid role")
  ]
}
export {
  userRegisterValidator,
  userLoginValidator,
  userChangeCurrentPasswordValidator,
  userForgotPasswordValidator,
  userResetForgotPasswordValidator,
  createProjectValidator,
  addMemberToProjectValidator
};
