import FareSettings from "../models/FareSettings.js";
import Driver from "../models/Driver.js";
import { DEFAULT_RATES } from "../utils/fare.js";

export async function drivers(req, res, next) {
  try {
    res.json(await Driver.find().populate("user", "name phone email").sort({ createdAt: -1 }));
  } catch (e) { next(e); }
}

export async function verify(req, res, next) {
  try {
    const d = await Driver.findById(req.params.id);
    if (!d) return res.status(404).json({ message: "Driver not found." });
    if (!["approved", "rejected", "pending"].includes(req.body.status)) {
      return res.status(400).json({ message: "Invalid status." });
    }
    d.verificationStatus = req.body.status;
    await d.save();
    res.json(d);
  } catch (e) { next(e); }
}

function freshRates() {
  return Object.fromEntries(Object.entries(DEFAULT_RATES).map(([name, values]) => [name, { ...values }]));
}

export async function getFare(req, res, next) {
  try {
    let s = await FareSettings.findOne();
    if (!s) {
      s = await FareSettings.create({ rates: freshRates(), platformRate: 2, gstRate: 5, version: 2 });
    } else if (s.version !== 2) {
      s.rates = freshRates();
      s.platformRate = 2;
      s.gstRate = 5;
      s.version = 2;
      await s.save();
    }
    res.json(s);
  } catch (e) { next(e); }
}

export async function setFare(req, res, next) {
  try {
    let s = await FareSettings.findOne();
    if (!s) s = new FareSettings({ rates: freshRates() });
    if (req.body.rates) s.rates = req.body.rates;
    if (req.body.platformRate !== undefined) s.platformRate = Number(req.body.platformRate);
    if (req.body.gstRate !== undefined) s.gstRate = Number(req.body.gstRate);
    s.version = 2;
    await s.save();
    res.json(s);
  } catch (e) { next(e); }
}
