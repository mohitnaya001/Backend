import mongoose, {Schema} from "mongoose";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

const userSchema = new Schema({
    fullname:{
        type:String,
        required : true,
        trim:true,
        index:true
    },
    email:{
        type:String,
        required:true,
        lowercase: true,
        unique:true,
        trim:true
    },
    password:{
        type:String,
        required:[true, 'Password is required']
    },
    username:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true,
        index:true
    },  
    avatar:{
        type:String, //Cloudinary url
        required:true
    },
    coverImage:{
        type:String //Cloudinary url
    },
    watchHistory:[ {
        type:mongoose.Schema.Types.ObjectId,
        ref:'Video'
    }],
    refreshToken:{
        type:String,   
    }


},{timestamps:true})

userSchema.pre("save", async function(next){
    if(!this.isModified('password')) return next();
    this.password =await bcrypt.hash(this.password,10)
    next()
})

userSchema.methods.isPasswordCorrect = async function 
(passwrod){
    return await bcrypt.compare(passwrod,this.password)
}

User.Schema.methods.generateAccessToken = function (){
    return jwt.sign(
        {
            _id : this._id,
            fullname : this.fullname,
            email : this.email,
            username : this.username

        },
        process.env.ACCESS_TOKEN_SECRET,{
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}
user.Schema.methods.generateRefreshToken = function ()
{
    return jwt.sign(
        {
            _id : this._id,
        },
        process.env.REFRESH_TOKEN_SECRETE,{
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}

export const User = mongoose.model("User", userSchema)