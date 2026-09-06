import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    rates: { type: Object, default: {} },
    platformRate: { type: Number, default: 2 },
    gstRate: { type: Number, default: 5 },
    version: { type: Number, default: 2 }
  },
  { timestamps: true }
);

export default mongoose.model("FareSettings", schema);
