"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const env_config_1 = require("./env-config");
const connectDB = async () => {
    await mongoose_1.default.connect(env_config_1.envConfig.mongodb_uri);
    console.log("✅ MongoDB connected");
};
exports.default = connectDB;
