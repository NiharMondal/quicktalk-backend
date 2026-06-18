"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = void 0;
const async_handler_1 = __importDefault(require("../../utils/async-handler"));
const send_response_1 = __importDefault(require("../../utils/send-response"));
const auth_service_1 = require("./auth.service");
const register = (0, async_handler_1.default)(async (req, res) => {
    const result = await auth_service_1.authService.registerUser(req.body);
    (0, send_response_1.default)(res, {
        statusCode: 201,
        message: "User registered successfully",
        result,
    });
});
const login = (0, async_handler_1.default)(async (req, res) => {
    const result = await auth_service_1.authService.loginUser(req.body);
    (0, send_response_1.default)(res, {
        statusCode: 200,
        message: "Login successful",
        result,
    });
});
const getMe = (0, async_handler_1.default)(async (req, res) => {
    const result = await auth_service_1.authService.getCurrentUser(req.user.id);
    (0, send_response_1.default)(res, {
        statusCode: 200,
        message: "Current user fetched successfully",
        result,
    });
});
const logout = (0, async_handler_1.default)(async (req, res) => {
    await auth_service_1.authService.logoutUser(req.user.id);
    (0, send_response_1.default)(res, {
        statusCode: 200,
        message: "Logout successful",
        result: null,
    });
});
exports.authController = { register, login, getMe, logout };
