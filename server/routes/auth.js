import { Router } from "express";

import {
    register,
    login,
    me
} from "../controllers/auth.js";

import { protect } from "../middleware/auth.js";


const r = Router();


// Register
r.post("/register", register);


// Login
r.post("/login", login);


// Current logged-in user
r.get("/me", protect, me);


export default r;