const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");
const Trip = require("../models/Trip");
const auth = require("../middleware/authMiddleware");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
// bcrypt ignores everything after 72 bytes, so refuse longer passwords instead of silently cutting them.
const MAX_PASSWORD_BYTES = 72;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  // Only failed attempts count, so people sharing a network are not locked out by normal use.
  skipSuccessfulRequests: true,
  message: { message: "Too many attempts. Please wait a few minutes and try again." },
});

// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("packpal-placeholder", 10);

const createToken = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const publicUser = (user) => ({ _id: user._id, name: user.name, email: user.email, createdAt: user.createdAt });
// Anything that is not a string (for example {"$gt": ""}) becomes empty and is rejected.
const str = (value) => (typeof value === "string" ? value : "");

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post(
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    const name = str(req.body.name).trim();
    const email = str(req.body.email).trim().toLowerCase();
    const password = str(req.body.password);

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }
    if (name.length > 80) return res.status(400).json({ message: "Name is too long" });
    if (email.length > 254 || !EMAIL.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }
    if (password.length < MIN_PASSWORD) {
      return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD} characters` });
    }
    if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
      return res.status(400).json({ message: "Password is too long" });
    }

    if (await User.exists({ email })) {
      return res.status(409).json({ message: "Email already registered" });
    }

    let user;
    try {
      user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ message: "Email already registered" });
      throw err;
    }

    return res.status(201).json({
      message: "User registered successfully",
      token: createToken(user),
      user: publicUser(user),
    });
  })
);

/**
 * @route   POST /api/auth/login
 * @desc    Login user and get token
 * @access  Public
 */
router.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const email = str(req.body.email).trim().toLowerCase();
    const password = str(req.body.password);

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    const isMatch = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
    if (!user || !isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    return res.json({ message: "Login successful", token: createToken(user), user: publicUser(user) });
  })
);

/**
 * @route   GET /api/auth/user
 * @desc    Get current logged-in user
 * @access  Private
 */
router.get(
  "/user",
  auth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json(publicUser(user));
  })
);

/**
 * @route   DELETE /api/auth/user
 * @desc    Delete the account and every trip in it (asks for the password again)
 * @access  Private
 */
router.delete(
  "/user",
  authLimiter,
  auth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (!(await bcrypt.compare(str(req.body.password), user.password))) {
      return res.status(403).json({ message: "That password is not correct" });
    }
    await Trip.deleteMany({ userId: user._id });
    await user.deleteOne();
    return res.json({ message: "Account deleted" });
  })
);

module.exports = router;
