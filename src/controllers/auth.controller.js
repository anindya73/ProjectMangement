import { User } from "../model/user.model.js";
import { ApiResponse } from "../utils/api-response.js";
import { apiError } from "../utils/api-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import jwt from "jsonwebtoken";
import { sendEmail, emailVerificationMailgenContent } from "../utils/mail.js";

const generateAccessTokenAndRefreshToken = async (userId) => {
  try {
    const user = await User.findById(userId);
     if (!user) {
       throw new apiError(404, "User not found");
     }
    const accessToken = user.generateAccessToken();
    //console.log("accessToken:", accessToken);
    const refreshToken = user.generateRefreshToken();
    //console.log("refreshToken:", refreshToken);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
  } catch (error) {
    console.log("error:",error);
    throw new apiError(500, "Error generating access token and refresh token");
  }
};

const registerUser = asyncHandler(async (req, res) => {
  const { email, username, password, role } = req.body;
  const existingUser = await User.findOne({
    $or: [{ email }, { username }],
  });
  if (existingUser) {
    throw new apiError(
      409,
      "User with this email or username already exists",
      [],
    );
  }

  const user = await User.create({
    email,
    password,
    username,
    isEmailVerified: false,
  });
  const { unHashedToken, hashedToken, tokenExpiry } =
    user.generateTemporaryToken();
  user.emailVerificationToken = hashedToken;
  user.emailVerificationExpiry = tokenExpiry;
  await user.save({ validateBeforeSave: false });

  await sendEmail({
    email: user?.email,
    subject: "Please verify your email",
    mailgenContent: emailVerificationMailgenContent(
      user.username,
      `${req.protocol}://${req.get("host")}/api/v1/user/verify-email/${unHashedToken}`,
    ),
  });
  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
  );
  if (!createdUser) {
    throw new apiError(500, "Error creating user", []);
  }
  return res
    .status(201)
    .json(
      new ApiResponse(
        200,
        { user: createdUser },
        "User registered successfully and verification email has been sent on your email",
      ),
    );
});

const login = asyncHandler(async (req, res) => {
  const { email, password, username } = req.body;
  if (!email) {
    throw new apiError(400, "Email is required");
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new apiError(404, "User not found");
  }
  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) {
    throw new apiError(400, "Invalid password");
  }
  const { accessToken, refreshToken } = await generateAccessTokenAndRefreshToken(
    user._id,
  );
  const loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
  );
  const options = {
    httpOnly: true,
    secure: true,
  };
  return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
      new ApiResponse(
        200,
        {
          user: loggedInUser,
          accessToken,
          refreshToken,
        },
        "User logged in successfully",
      ),
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id, 
    {
      $set:{
        refreshToken: "",
      },
    },
    {
      new: true,
    },
  );
  const options = {
    httpOnly: true,
    secure: true,
  }
  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logged out successfully"));
})
const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(
      200, req.user, "Current user fetched successfully"
    ));
      
})
const verifyEmail = asyncHandler(async (req, res) => {
  const {verificationToken}= req.params;
  if(!verificationToken){
    throw new apiError(400, "Verification token is missing");
  }
  let hashedToken=crypto
    .createHash("sha256")
    .update(verificationToken)
    .digest("hex");

  const user=await User.findOneAndUpdate(
    {
      emailVerificationToken: hashedToken,
      emailVerificationExpiry: { $gt: Date.now() },
    })
    if(!user){
      throw new apiError(400, "Token is invalid or expired");
    }
    user.emailVerificationToken=undefined;
    user.emailVerificationExpiry=undefined;
    user.isEmailVerified=true;
    user.save({validateBeforeSave: false});
   return  res
    .status(200)
    .json(new ApiResponse(
    200,
    {isEmailVerified: true}, 
    "Email verified successfully"
  )
);
});
const resendEmailVerification = asyncHandler(async (req, res) => {
  const user=await User.findById(req.user._id);
  if(!user){
    throw new apiError(404, "User does not exist");
  }
  if(user.isEmailVerified){
    throw new apiError(409, "Email is already verified");
  }
  const { unHashedToken, hashedToken, tokenExpiry } =
    user.generateTemporaryToken();
  user.emailVerificationToken = hashedToken;
  user.emailVerificationExpiry = tokenExpiry;
  await user.save({ validateBeforeSave: false });

  await sendEmail({
    email: user?.email,
    subject: "Please verify your email",
    mailgenContent: emailVerificationMailgenContent(
      user.username,
      `${req.protocol}://${req.get("host")}/api/v1/user/verify-email/${unHashedToken}`,
    ),
  })
  return res
    .status(200)
    .json(new ApiResponse(
      200, 
      {}, 
      "Verification email sent to your email"
    ));

});
const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies.refreshToken;
  if (!incomingRefreshToken) {
    throw new apiError(401, "Unauthorised access");
  }
  try{
    const decodedToken=jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET);
    const user=await User.findById(decodedToken?._id);
    if(!user)
    {
      throw new apiError(404, "Invalid refresh token");
    }
    if(incomingRefreshToken !== user.refreshToken){
      throw new apiError(401, "Refresh token is expired");
    }
    const options = {
      httpOnly: true,
      secure: true,
  }
  const { accessToken, refreshToken: newRefreshToken } = await generateAccessTokenAndRefreshToken(user._id);
  user.refreshToken = newRefreshToken;
  await user.save();
  return res
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", newRefreshToken, options)
    .status(200)
    .json(new ApiResponse(
      200,
      { accessToken, refreshToken: newRefreshToken },
      "Access token refreshed successfully"
    ));
  }
  catch(error){
    throw new apiError(401, "Invalid refresh token");
  }

});
const forgotPasswordRequest = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    throw new apiError(400, "User does not exist");
  }
  const { unHashedToken, hashedToken, tokenExpiry } = user.generateTemporaryToken();
  user.passwordResetToken = hashedToken;
  user.passwordResetExpiry = tokenExpiry;
  await user.save({ validateBeforeSave: false });
   await sendEmail({
     email: user?.email,
     subject: "Password reset request",
     mailgenContent: passwordResetMailgenContent(
       user.username,
       `${process.env.FORGOT_PASSWORD_REDIRECT_URL}/${unHashedToken}`,
     ),
   });
  return res
    .status(200)
    .json(new ApiResponse(
      200, 
      {}, 
      "Password reset instructions have been sent to your email"
    ));
});
const resetForgotPassword = asyncHandler(async (req, res) => {
  const {resetToken}= req.params;
  const {newPassword}= req.body;

  let hashedToken=crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");
    const user=await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpiry: { $gt: Date.now() },
    });
    if(!user){
      throw new apiError(489, "Token is invalid or expired");
    }
    user.forgotPasswordToken=undefined;
    user.forgotPasswordExpiry=undefined;
    user.password=newPassword;
    await user.save({ validateBeforeSave: false });
    return res
    .status(200)
    .json(new ApiResponse(
      200, 
      {}, 
      "Password has been reset successfully"
    ));
});
const changeCurrentPassword = asyncHandler(async (req, res) => {
  const {oldPassword, newPassword} = req.body;
  const user = await User.findById(req.user._id);
  const isPasswordValid = await user.isPasswordCorrect(oldPassword);
  if (!isPasswordValid) {
    throw new apiError(400, "Invalid old password");
  }
  user.password = newPassword;
  await user.save({ validateBeforeSave: false });
  return res
    .status(200)
    .json(new ApiResponse(
      200, 
      {}, 
      "Password has been changed successfully"
    ));
});


export { registerUser, login, logoutUser, getCurrentUser, verifyEmail, resendEmailVerification, forgotPasswordRequest, refreshAccessToken ,resetForgotPassword, changeCurrentPassword};
