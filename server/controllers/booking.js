import { confirmDelivery } from "./delivery.js";
import Booking from "../models/Booking.js";import Driver from "../models/Driver.js";import FareSettings from "../models/FareSettings.js";import {fare,DEFAULT_RATES} from "../utils/fare.js";import {route} from "../services/route.js";
async function settings(){return await FareSettings.findOne()||{rates:DEFAULT_RATES,platformRate:2,gstRate:5};}
export async function preview(req,res,next){try{const s=await settings();res.json(fare(req.body.distanceKm,req.body.weight,req.body.truckType,s));}catch(e){next(e);}}
export async function create(req,res,next){try{const{loadType,weight,truckType,pickupLocation,dropLocation,notes,paymentMethod}=req.body;if(!loadType||!weight||!truckType||!pickupLocation||!dropLocation)return res.status(400).json({message:"Complete booking details are required."});const rt=route(pickupLocation,dropLocation),s=await settings(),f=fare(rt.distanceKm,weight,truckType,s),b=await Booking.create({customer:req.user._id,loadType,weight:+weight,truckType,pickupLocation,dropLocation,notes,paymentMethod:paymentMethod==="ONLINE"?"ONLINE":"CASH",distanceKm:rt.distanceKm,estimatedTimeMin:rt.durationMin,estimatedFare:f.total,finalFare:f.total,fareBreakdown:f});res.status(201).json(b);}catch(e){next(e);}}
export async function mine(req,res,next){try{let q={};if(req.user.role==="customer")q.customer=req.user._id;else{const d=await Driver.findOne({user:req.user._id});q.driver=d?d._id:null;}res.json(await Booking.find(q).populate("customer","name phone email").populate({path:"driver",populate:{path:"user",select:"name phone email"}}).sort({createdAt:-1}));}catch(e){next(e);}}
export async function available(req,res,next){try{res.json(await Booking.find({status:"REQUESTED",driver:null}).sort({createdAt:-1}));}catch(e){next(e);}}
export async function get(req,res,next){try{const b=await Booking.findById(req.params.id).populate("customer","name phone email").populate({path:"driver",populate:{path:"user",select:"name phone email"}});if(!b)return res.status(404).json({message:"Booking not found."});if(req.user.role==="customer"&&b.customer._id.toString()!==req.user._id.toString())return res.status(403).json({message:"Not allowed."});if(req.user.role==="driver"){const d=await Driver.findOne({user:req.user._id});if(!d||!b.driver||b.driver._id.toString()!==d._id.toString())return res.status(403).json({message:"This booking is not assigned to your driver account."});}let driverDetails=null;if(b.driver)driverDetails=await Driver.findById(b.driver._id).populate("user","name phone email");res.json({...b.toObject(),driverDetails});}catch(e){next(e);}}
export async function accept(req,res,next){try{const d=await Driver.findOne({user:req.user._id});if(!d)return res.status(404).json({message:"Driver profile not found."});if(d.verificationStatus!=="approved")return res.status(403).json({message:"Driver must be approved by admin before accepting loads."});const b=await Booking.findOneAndUpdate({_id:req.params.id,status:"REQUESTED",driver:null},{driver:d._id,status:"ACCEPTED"},{new:true});if(!b)return res.status(409).json({message:"Load already accepted."});req.app.get("io")?.to(`booking:${b._id}`).emit("booking-updated",b);res.json(b);}catch(e){next(e);}}
const next={ACCEPTED:"DRIVER_ON_THE_WAY",DRIVER_ON_THE_WAY:"ARRIVED_PICKUP",ARRIVED_PICKUP:"LOAD_PICKED_UP",LOAD_PICKED_UP:"IN_TRANSIT",IN_TRANSIT:"ARRIVED_DESTINATION",ARRIVED_DESTINATION:"DELIVERED"};
export async function status(req, res, nextFn) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking not found." });

    const filter = { _id: booking._id, status: booking.status };
    if (req.user.role === "driver") {
      const driver = await Driver.findOne({ user: req.user._id });
      if (!driver || !booking.driver?.equals(driver._id)) {
        return res.status(403).json({ message: "This trip is not assigned to you." });
      }
      filter.driver = driver._id;
    }
    const target = req.body.status;
    if (!next[booking.status] || next[booking.status] !== target) {
      return res.status(409).json({ message: "The trip cannot move to that stage. Refresh the trip." });
    }

    let updated;
    if (target === "DELIVERED") {
      if (req.user.role !== "driver") {
        return res.status(403).json({ message: "Only the assigned driver can confirm the handoff." });
      }
      updated = await confirmDelivery(filter, req.body.deliveryCode);
    } else {
      updated = await Booking.findOneAndUpdate(filter, { $set: { status: target } }, { new: true });
    }
    if (!updated) return res.status(409).json({ message: "The trip changed. Refresh the trip." });
    req.app.get("io")?.to(`booking:${updated._id}`).emit("booking-updated", updated);
    await updated.populate([
      { path: "customer", select: "name phone email" },
      { path: "driver", populate: { path: "user", select: "name phone email" } }
    ]);
    res.json(updated);
  } catch (error) { nextFn(error); }
}
export async function location(req,res,next){try{const d=await Driver.findOne({user:req.user._id}),lat=+req.body.latitude,lon=+req.body.longitude;if(!d)return res.status(404).json({message:"Driver profile not found."});if(!Number.isFinite(lat)||!Number.isFinite(lon))return res.status(400).json({message:"Invalid coordinates."});const b=await Booking.findOne({_id:req.params.id,driver:d._id});if(!b)return res.status(404).json({message:"Trip not found."});b.currentLocation={latitude:lat,longitude:lon,address:b.currentLocation?.address||""};d.currentLocation={latitude:lat,longitude:lon};await Promise.all([b.save(),d.save()]);req.app.get("io")?.to(`booking:${b._id}`).emit("driver-location",b.currentLocation);res.json(b.currentLocation);}catch(e){next(e);}}
