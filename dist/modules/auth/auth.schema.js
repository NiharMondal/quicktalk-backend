"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
exports.registerSchema = zod_1.z.object({
    username: zod_1.z
        .string()
        .min(3, "Username must be at least 3 characters")
        .max(30, "Username must be at most 30 characters")
        .trim(),
    email: zod_1.z.email("A valid email is required"),
    password: zod_1.z
        .string()
        .min(6, "Password must be at least 6 characters")
        .max(100, "Password must be at most 100 characters"),
    avatarUrl: zod_1.z.url("avatarUrl must be a valid URL").optional(),
});
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.email("A valid email is required"),
    password: zod_1.z.string().min(1, "Password is required"),
});
