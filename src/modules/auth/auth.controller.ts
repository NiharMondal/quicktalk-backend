import { Request, Response } from "express";
import asyncHandler from "../../utils/async-handler";
import sendResponse from "../../utils/send-response";
import { authService } from "./auth.service";

const register = asyncHandler(async (req: Request, res: Response) => {
	const result = await authService.registerUser(req.body);

	sendResponse(res, {
		statusCode: 201,
		message: "User registered successfully",
		result,
	});
});

const login = asyncHandler(async (req: Request, res: Response) => {
	const result = await authService.loginUser(req.body);
	res.cookie("token", result.token);
	sendResponse(res, {
		statusCode: 200,
		message: "Login successful",
		result,
	});
});

const getMe = asyncHandler(async (req: Request, res: Response) => {
	const result = await authService.getCurrentUser(req.user!.id);

	sendResponse(res, {
		statusCode: 200,
		message: "Current user fetched successfully",
		result,
	});
});

const logout = asyncHandler(async (req: Request, res: Response) => {
	await authService.logoutUser(req.user!.id);

	sendResponse(res, {
		statusCode: 200,
		message: "Logout successful",
		result: null,
	});
});

export const authController = { register, login, getMe, logout };
