"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const CustomError_1 = __importDefault(require("../../lib/CustomError"));
const env_config_1 = require("../../config/env-config");
const user_model_1 = __importDefault(require("../user/user.model"));
const SALT_ROUNDS = 10;
const generateToken = (payload) => {
    const options = {
        expiresIn: env_config_1.envConfig.jwt_expires_in,
    };
    return jsonwebtoken_1.default.sign(payload, env_config_1.envConfig.jwt_secret, options);
};
const sanitizeUser = (user) => {
    const obj = user.toObject();
    delete obj.passwordHash;
    return obj;
};
const registerUser = async (payload) => {
    const existing = await user_model_1.default.findOne({
        $or: [{ email: payload.email }, { username: payload.username }],
    });
    if (existing) {
        throw new CustomError_1.default(409, "User with this email or username already exists");
    }
    const passwordHash = await bcrypt_1.default.hash(payload.password, SALT_ROUNDS);
    const user = await user_model_1.default.create({
        username: payload.username,
        email: payload.email,
        passwordHash,
        avatarUrl: payload.avatarUrl,
    });
    const token = generateToken({ id: user._id.toString(), email: user.email });
    return { user: sanitizeUser(user), token };
};
const loginUser = async (payload) => {
    const user = await user_model_1.default.findOne({ email: payload.email }).select("+passwordHash");
    if (!user) {
        throw new CustomError_1.default(401, "Invalid email or password");
    }
    const isMatch = await bcrypt_1.default.compare(payload.password, user.passwordHash);
    if (!isMatch) {
        throw new CustomError_1.default(401, "Invalid email or password");
    }
    const token = generateToken({ id: user._id.toString(), email: user.email });
    return { user: sanitizeUser(user), token };
};
const getCurrentUser = async (userId) => {
    const user = await user_model_1.default.findById(userId);
    if (!user) {
        throw new CustomError_1.default(404, "User not found");
    }
    return user;
};
const logoutUser = async (userId) => {
    await user_model_1.default.findByIdAndUpdate(userId, {
        isOnline: false,
        lastSeen: new Date(),
    });
};
exports.authService = {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
};
