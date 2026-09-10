import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Driver from "../models/Driver.js";
import { tokenFor } from "../utils/token.js";


export async function register(req, res, next) {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "User already exists. Please login."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const userRole = role === "driver" ? "driver" : "customer";

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: userRole
        });

        if (user.role === "driver") {
            await Driver.create({
                user: user._id
            });
        }

        res.status(201).json({
            message: "Registration successful.",
            token: tokenFor(user),
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone || "",
                role: user.role
            }
        });

    } catch (error) {
        next(error);
    }
}


export async function login(req, res, next) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(404).json({
                message: "Account does not exist. Please register."
            });
        }

        if (!user.password) {
            return res.status(400).json({
                message: "This account does not have a password. Please register again."
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        res.json({
            message: "Login successful.",
            token: tokenFor(user),
            user: {
                id: user._id,
                name: user.name,
                email: user.email || "",
                phone: user.phone || "",
                role: user.role
            }
        });

    } catch (error) {
        next(error);
    }
}


export const me = (req, res) => {
    res.json({
        id: req.user._id,
        name: req.user.name,
        email: req.user.email || "",
        phone: req.user.phone || "",
        role: req.user.role
    });
};