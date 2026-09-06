import mongoose from "mongoose";
const s=new mongoose.Schema({name:{type:String,required:true},phone:{type:String,unique:true,sparse:true},email:{type:String,unique:true,sparse:true,lowercase:true},role:{type:String,enum:["customer","driver","admin"],default:"customer"}},{timestamps:true});export default mongoose.model("User",s);
