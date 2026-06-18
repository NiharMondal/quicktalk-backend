"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.envConfig = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const zod_1 = require("zod");
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    PORT: zod_1.z.coerce.number().default(8080),
    MONGODB_URI: zod_1.z.string().min(1, "MONGODB_URI is required"),
    JWT_SECRET: zod_1.z.string().min(1, "JWT_SECRET is required"),
    JWT_EXPIRES_IN: zod_1.z.string().default("7d"),
    CLIENT_ORIGIN: zod_1.z.string().default("http://localhost:3000"),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error("❌ Invalid environment variables:");
    console.error(parsed.error.issues);
    process.exit(1);
}
exports.envConfig = {
    port: parsed.data.PORT,
    mongodb_uri: parsed.data.MONGODB_URI,
    jwt_secret: parsed.data.JWT_SECRET,
    jwt_expires_in: parsed.data.JWT_EXPIRES_IN,
    client_origin: parsed.data.CLIENT_ORIGIN,
};
