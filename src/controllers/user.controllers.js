import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.models.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponce } from "../utils/ApiResponce.js";
import jwt from 'jsonwebtoken'

const genrerateAccessAndRefreshToken = async (userId) => {
  try {
    const user = await User.findById(userId);
    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();
    (user.refreshToken, await user.save({ ValidateBeforeSave: false }));
    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(
      500,
      "somthing went wrong while generating refresh and access token"
    );
  }
};

const registerUser = asyncHandler(async (req, res) => {
  //get user details from frontend
  const { username, fullname, email, password } = req.body;
  // console.log("email", email);
  // console.log("fullname", fullname);

  // if (fullname === ""){
  //     throw new ApiError(400,"Full name is required")
  // }

  // validation - (not empty)
  if ([fullname, username, email, password].some((field) => !field?.trim())) {
    throw new ApiError(400, "All fields are required");
  }

  // Check if User already exists or not by {username and email}
  const existedUser = await User.findOne({
    $or: [{ username }, { email }],
  });

  if (existedUser) {
    throw new ApiError(409, "User already exists");
  }

  //check for images , check for avatar
  const avatarLocalPath = req.files?.avatar?.[0]?.path;
  const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

  if (!avatarLocalPath) {
    throw new ApiError(404, "Avatar file is required");
  }
  // Upload avatar and cover image on cloudinary

  const avatar = await uploadOnCloudinary(avatarLocalPath);

  const coverImage = coverImageLocalPath
    ? await uploadOnCloudinary(coverImageLocalPath)
    : null;

  if (!avatar) {
    throw new ApiError(500, "Failed to upload avatar to Cloudinary");
  }

  //create user object - for entry DB
  const user = await User.create({
    fullname,
    avatar: avatar.url,
    coverImage: coverImage?.url || "",
    email,
    password,
    username: username.toLowerCase(),
  });
  // remove password and refresh token
  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  //Check User Creation
  if (!createdUser) {
    throw new ApiError(500, "somthing went wrong while registering the user");
  }

  // Send response
  return res
    .status(201)
    .json(new ApiResponce(201, createdUser, "User registered Successfully"));
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password, username } = req.body;

  if (!username && !email) {
    throw new ApiError(400, "Username or password is required");
  }

  const user = await User.findOne({
    $or: [{ username }, { email }],
  });

  if (!user) {
    throw new ApiError(404, "User does not exist");
  }

  const isPasswordvalid = await user.isPasswordCorrect(password);

  if (!isPasswordvalid) {
    throw new ApiError(404, "Password is inCorrect");
  }

  const { accessToken, refreshToken } = await genrerateAccessAndRefreshToken(
    user._id
  );

  const loggedInUser = await User.findById(user._id).select(
    "-password -refreshToken"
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
      new ApiResponce(
        200,
        {
          user: loggedInUser,
          accessToken,
          refreshToken,
        },
        "user logged in Successfully"
      )
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $unset: {
        refreshToken: undefined,
      },
    },
    {
      returnDocument: "after",
    }
  );

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponce(200, {}, "User logged Out"));
});

const refreshAccessToken = asyncHandler(async(req,res)=>{
  const incomingRefreshToken = req.cookie.
  refreshToken || req.body.refreshToken

  if (!incomingRefreshToken){
    throw new ApiError(401, "unauthorized request")
  }
  try {
    const decodedToken = jwt.verify(
      incomingRefreshToken, 
      process.env.REFRESH_TOKEN_SECRETE
    )
  
    const user = await User.findById(decodedToken?._id)
  
    if (!user){
      throw new ApiError(401, "Invalid refresh token")
    }
  
    if (!incomingRefreshToken !== user?.refreshToken){
        throw new ApiError(401, "refresh token is expired or used")
    }
  
    const options ={
      httpOnly:true,
      secure:true
    }
  
    const {accessToken, newRefreshToken} = await genrerateAccessAndRefreshToken(user._id)
  
    return res
    .status(200)
    .cokkie("accessToken", accessToken, options)
    .cokkie("refreshToken", newRefreshToken, options)
    .json(
      new ApiResponce(
        200,
        {accessToken, refreshToken:newRefreshToken},
        "Access Token refreshed"
      )
    )
  
  } catch (error) {
    throw  new ApiError(401,"Invalid refresh token")
  }

})

const changeCurrentPassword = asyncHandler(async(req,res)=>{
  const {oldPassword, newPassword, } = req.body
  // if(!(newPassword === cnfPassword)){  
  //   throw new ApiError(401, "Password not match")
  // }
  const user = await User.findById(req.user?._id)
  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)

  if(!isPasswordCorrect){
    throw new ApiError(400, "invalid Old Password")
  }

  user.password = newPassword
  await user.save({ValidateBeforeSave: false})

  return res
  .status(200)
  .json(new ApiResponce(200, {}, "Password Changed successfully"))
})

const getCurrentUser = asyncHandler(async(req,res)=>{
  return res
  .status(200)
  .json(200,req.user, "Current user fatched successfully")
})

const updateAccountDetails = asyncHandler(async(req,res)=>{
  const {fullname,email} = req.body
  if (!fullname || !email){
    throw new ApiError(400, "All fields are required")
  }

  const user = User.findByIdAndUpdate(
    req.user?._id,
    {
      $set:{
        fullname,
        email
      },
    },
    {
      new:true
    }
  ).select("-password")

  return res
  .status(200)
  .json(new ApiResponce(200,"Account Details updated successfully"))

})

const updateUserAvatar = asyncHandler(async(req,res)=>{
  const avatarLocalPath = req.file?.path
  if (!avatarLocalPath){
    throw new ApiError(400,"Avatar file is missing")
  }

  const avatar =await uploadOnCloudinary(avatarLocalPath)

  if (!avatar.url){
    throw new ApiError(400,"Error while uploading on avatar")
  }
     const user = await User.findByIdAndUpdate(
      req.user?._id,
      {
        $set:{
          avatar: avatar.url
        }
      },
      {new:true}
      
    ).select("-password")
    return res
    .status(200)
    .json(new ApiResponce(200, user, "avatar updated successfully"))
})

const updateUserCoverImage = asyncHandler(async(req,res)=>{
  const coverImageLocalPath =req.file?.path

  if(!coverImageLocalPath){
    throw new ApiError(400,"cover image is missing")
  }

  const coverImage = await uploadOnCloudinary(coverImageLocalPath)

  if (!coverImage.url){
    throw new ApiError(400, "Error while uploading coverimage")
  }

  const user =  await User.findByIdAndUpdate(
  req.user?._id,
  {
    $set:{
      coverImage : coverImage.url
    }
  },
  {new:true}
  ).select("-password")

  return res
  .status(200)
  .json(new ApiResponce(200, user, "Coverimage updated successfully"))
})


export { 
  registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage
    
 };
