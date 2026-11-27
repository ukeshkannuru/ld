import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import express from "express";
import mongoose from "mongoose";
import routes from "../routes/booking.js";
import User from "../models/User.js";
import Driver from "../models/Driver.js";
import Booking from "../models/Booking.js";
import { tokenFor } from "../utils/token.js";

test("recipient code controls delivery and records the handoff once", async t => {
  const mongo = process.env.TEST_MONGO_URI;
  assert.ok(mongo, "Set TEST_MONGO_URI to a test MongoDB server.");
  process.env.JWT_SECRET = randomBytes(32).toString("hex");
  await mongoose.connect(mongo, { dbName: "delivery_test_" + randomUUID().replaceAll("-", ""), serverSelectionTimeoutMS: 5000 });
  t.after(async () => {
    await mongoose.connection.dropDatabase(); // This test creates its own uniquely named database.
    await mongoose.disconnect();
  });
  const app = express();
  app.use(express.json());
  app.use("/api/bookings", routes);
  app.use((error, req, res, next) => res.status(error.status || 500).json({ message: error.message }));
  const server = await new Promise(resolve => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const root = "http://127.0.0.1:" + server.address().port + "/api/bookings";

  async function account(role) {
    const user = await User.create({ name: role, email: randomUUID() + "@example.test", password: "unused-test-value", role });
    return { user, token: tokenFor(user) };
  }
  const customer = await account("customer"), outsider = await account("customer");
  const driver = await account("driver"), otherDriver = await account("driver"), admin = await account("admin");
  const assigned = await Driver.create({ user: driver.user._id, verificationStatus: "approved" });
  await Driver.create({ user: otherDriver.user._id, verificationStatus: "approved" });
  const booking = await Booking.create({ customer: customer.user._id, driver: assigned._id, loadType: "Boxes",
    weight: 10, truckType: "Mini Truck", status: "IN_TRANSIT" });
  async function request(actor, verb, path, body) {
    const response = await fetch(root + "/" + booking.id + path, {
      method: verb, headers: { Authorization: "Bearer " + actor.token, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, data: await response.json() };
  }
  const issue = (actor = customer) => request(actor, "POST", "/delivery-code");
  const confirm = (actor, code) => request(actor, "PATCH", "/status", { status: "DELIVERED", deliveryCode: code });
  assert.equal((await issue()).status, 409);
  assert.equal((await request(driver, "PATCH", "/status", { status: "ARRIVED_DESTINATION" })).status, 200);
  assert.equal((await issue(driver)).status, 403);
  assert.equal((await issue(outsider)).status, 409);
  assert.equal((await confirm(driver)).status, 400);
  const first = await issue();
  assert.match(first.data.code, /^\d{6}$/);
  const wrong = first.data.code === "000000" ? "000001" : "000000";
  assert.equal((await confirm(admin, first.data.code)).status, 403);
  assert.equal((await confirm(otherDriver, first.data.code)).status, 403);
  for (let i = 0; i < 5; i++) assert.equal((await confirm(driver, wrong)).status, 400);
  assert.equal((await confirm(driver, first.data.code)).status, 429);
  const second = await issue();
  assert.equal(second.status, 200);
  if (first.data.code !== second.data.code) assert.equal((await confirm(driver, first.data.code)).status, 400);
  await Booking.updateOne({ _id: booking._id }, { $set: { deliveryCodeExpiresAt: new Date(0) } });
  assert.equal((await confirm(driver, second.data.code)).status, 409);
  const last = await issue();
  const visible = await request(driver, "GET", "");
  assert.equal(visible.status, 200);
  assert.equal(visible.data.deliveryCodeHash, undefined);
  const results = await Promise.all([confirm(driver, last.data.code), confirm(driver, last.data.code)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  const proof = (await request(customer, "GET", "")).data;
  assert.equal(proof.status, "DELIVERED");
  assert.equal(proof.deliveryVerifiedBy, assigned.id);
  assert.ok(Date.parse(proof.completedAt));
  assert.equal((await issue()).status, 409);
  assert.equal((await confirm(driver, last.data.code)).status, 409);
});
