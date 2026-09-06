import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  method: { type: String, enum: ["CASH", "ONLINE"], default: "CASH" },
  status: { type: String, enum: ["PENDING", "PAID", "FAILED", "REFUNDED"], default: "PENDING" },
  provider: { type: String, enum: ["demo", "razorpay", "stripe", "cash"], default: "demo" },
  transactionId: { type: String, default: "" },
  paymentReference: { type: String, default: "" },
  paidAt: { type: Date, default: null },
  failureReason: { type: String, default: "" }
}, { timestamps: true });

export default mongoose.model("Payment", paymentSchema);
