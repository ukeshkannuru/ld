import mongoose from "mongoose";
const s=new mongoose.Schema({destination:String,channel:{type:String,enum:["email","phone"]},otpHash:String,name:String,role:{type:String,enum:["customer","driver"]},expiresAt:Date},{timestamps:true});s.index({expiresAt:1},{expireAfterSeconds:0});export default mongoose.model("Otp",s);
