import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import Booking from "../models/Booking.js";

const maxAttempts = 5;
const validityMs = 30 * 60_000;

function digest(bookingId, code) {
  return createHmac("sha256", process.env.JWT_SECRET)
    .update(`delivery:${bookingId}:${code}`)
    .digest("hex");
}

function reject(status, message) {
  return Object.assign(new Error(message), { status });
}

export async function issueDeliveryCode(req, res, next) {
  try {
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const expiresAt = new Date(Date.now() + validityMs);
    const result = await Booking.updateOne({
      _id: req.params.id, customer: req.user._id, status: "ARRIVED_DESTINATION"
    }, {
      $set: { deliveryCodeHash: digest(req.params.id.toLowerCase(), code), deliveryCodeExpiresAt: expiresAt, deliveryAttempts: 0 }
    });
    if (!result.matchedCount) {
      return res.status(409).json({ message: "A code is available to the booking customer once the driver arrives." });
    }
    res.set("Cache-Control", "no-store").json({ code, expiresAt });
  } catch (error) { next(error); }
}

export async function confirmDelivery(filter, code) {
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
    throw reject(400, "Enter the six-digit code from the recipient.");
  }
  const pending = await Booking.findOne(filter)
    .select("+deliveryCodeHash +deliveryCodeExpiresAt +deliveryAttempts");
  if (!pending?.deliveryCodeHash || pending.deliveryCodeExpiresAt <= new Date()) {
    throw reject(409, "Ask the booking customer to generate a new delivery code.");
  }
  if (pending.deliveryAttempts >= maxAttempts) {
    throw reject(429, "Too many attempts. Ask the booking customer for a new code.");
  }
  const active = {
    ...filter,
    deliveryCodeHash: pending.deliveryCodeHash,
    deliveryCodeExpiresAt: { $gt: new Date() },
    deliveryAttempts: { $lt: maxAttempts }
  };
  if (!timingSafeEqual(Buffer.from(digest(pending._id, code), "hex"), Buffer.from(pending.deliveryCodeHash, "hex"))) {
    await Booking.updateOne(active, { $inc: { deliveryAttempts: 1 } });
    throw reject(400, "Incorrect delivery code. Check the digits with the recipient.");
  }
  return Booking.findOneAndUpdate(active, {
    $set: { status: "DELIVERED", completedAt: new Date(), deliveryVerifiedBy: filter.driver },
    $unset: { deliveryCodeHash: 1, deliveryCodeExpiresAt: 1, deliveryAttempts: 1 }
  }, { new: true });
}
