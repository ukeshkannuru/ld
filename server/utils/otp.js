import crypto from "crypto";
export const newOtp=()=>String(Math.floor(100000+Math.random()*900000));
export const hashOtp=o=>crypto.createHash("sha256").update(String(o)).digest("hex");
