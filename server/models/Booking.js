import mongoose from "mongoose";
const loc=new mongoose.Schema({address:String,latitude:Number,longitude:Number},{_id:false});
const s=new mongoose.Schema({customer:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},driver:{type:mongoose.Schema.Types.ObjectId,ref:"Driver",default:null},loadType:{type:String,required:true},weight:{type:Number,required:true},truckType:{type:String,required:true},pickupLocation:loc,dropLocation:loc,pickupDate:Date,notes:String,distanceKm:Number,estimatedTimeMin:Number,estimatedFare:Number,finalFare:Number,fareBreakdown:{type:Object},status:{type:String,enum:["REQUESTED","ACCEPTED","DRIVER_ON_THE_WAY","ARRIVED_PICKUP","LOAD_PICKED_UP","IN_TRANSIT","ARRIVED_DESTINATION","DELIVERED","CANCELLED"],default:"REQUESTED"},currentLocation:loc,paymentMethod:{type:String,enum:["CASH","ONLINE"],default:"CASH"},paymentStatus:{type:String,enum:["PENDING","PAID","FAILED"],default:"PENDING"},completedAt:Date},{timestamps:true});
s.add({
  deliveryCodeHash: { type: String, select: false },
  deliveryCodeExpiresAt: { type: Date, select: false },
  deliveryAttempts: { type: Number, select: false },
  deliveryVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Driver" }
});
export default mongoose.model("Booking", s);
