import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");
  return secret;
};

const setAuthCookie = (res, userId, secret) => {
  const token = jwt.sign({ userId }, secret, {
    expiresIn: "7d",
  });
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

export const signup = async (req, res) => {
  try {
    const jwtSecret = getJwtSecret();
    const hashedPassword = await bcrypt.hash(req.body.password, 10);
    const user = await User.create({
      name: req.body.name,
      email: req.body.email,
      passwordHash: hashedPassword,
    });
    setAuthCookie(res, user._id, jwtSecret);
    res.status(201).json({ user });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already in use" });
    }
    res.status(500).json({ message: "Something went wrong" });
  }
};

export const login = async (req, res) => {
  try {
    const jwtSecret = getJwtSecret();
    const user = await User.findOne({ email: req.body.email });
    const match =
      user && (await bcrypt.compare(req.body.password, user.passwordHash));
    if (!match) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    setAuthCookie(res, user._id, jwtSecret);
    res.json({ user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Something went wrong" });
  }
};

export const me = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  res.json({ user });
};

export const logout = (req, res) => {
  res.clearCookie("token");
  res.status(204).send();
};
