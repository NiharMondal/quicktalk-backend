"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authGuard = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const CustomError_1 = __importDefault(require("../lib/CustomError"));
const env_config_1 = require("../config/env-config");
const user_model_1 = __importDefault(require("../modules/user/user.model"));
const authGuard = () => {
    return async (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader) {
                throw new CustomError_1.default(401, "Access token missing");
            }
            const token = authHeader.startsWith("Bearer ")
                ? authHeader.slice(7)
                : authHeader;
            const decoded = jsonwebtoken_1.default.verify(token, env_config_1.envConfig.jwt_secret);
            const user = await user_model_1.default.findById(decoded.id);
            if (!user) {
                throw new CustomError_1.default(401, "User not found");
            }
            req.user = { id: decoded.id, email: decoded.email };
            next();
        }
        catch (error) {
            if (error instanceof Error && error.name === "TokenExpiredError") {
                next(new CustomError_1.default(401, "Access token expired"));
            }
            else if (error instanceof Error &&
                error.name === "JsonWebTokenError") {
                next(new CustomError_1.default(401, "Invalid access token"));
            }
            else {
                next(error);
            }
        }
    };
};
exports.authGuard = authGuard;
