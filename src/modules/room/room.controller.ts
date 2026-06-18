import { Request, Response } from "express";
import asyncHandler from "../../utils/async-handler";
import sendResponse from "../../utils/send-response";
import { roomService } from "./room.service";

const createRoom = asyncHandler(async (req: Request, res: Response) => {
	const result = await roomService.createRoom(req.user!.id, req.body);

	sendResponse(res, {
		statusCode: 201,
		message: "Room created successfully",
		result,
	});
});

const createDirectRoom = asyncHandler(async (req: Request, res: Response) => {
	const result = await roomService.createDirectRoom(
		req.user!.id,
		req.body.userId
	);

	sendResponse(res, {
		statusCode: 200,
		message: "Direct conversation ready",
		result,
	});
});

const getUserRooms = asyncHandler(async (req: Request, res: Response) => {
	const result = await roomService.getUserRooms(req.user!.id);

	sendResponse(res, {
		statusCode: 200,
		message: "Rooms fetched successfully",
		result,
	});
});

const getRoom = asyncHandler(async (req: Request, res: Response) => {
	const result = await roomService.getRoomById(
		req.user!.id,
		String(req.params.id)
	);

	sendResponse(res, {
		statusCode: 200,
		message: "Room fetched successfully",
		result,
	});
});

const joinRoom = asyncHandler(async (req: Request, res: Response) => {
	const result = await roomService.joinRoom(
		req.user!.id,
		String(req.params.id)
	);

	sendResponse(res, {
		statusCode: 200,
		message: "Joined room successfully",
		result,
	});
});

export const roomController = {
	createRoom,
	createDirectRoom,
	getUserRooms,
	getRoom,
	joinRoom,
};
