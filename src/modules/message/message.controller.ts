import { Request, Response } from "express";
import asyncHandler from "../../utils/async-handler";
import sendResponse from "../../utils/send-response";
import { messageService } from "./message.service";
import { getMessagesQuerySchema } from "./message.schema";

const getRoomMessages = asyncHandler(async (req: Request, res: Response) => {
	const query = getMessagesQuerySchema.parse(req.query);

	const { messages, hasMore, nextCursor } = await messageService.getRoomMessages(
		req.user!.id,
		String(req.params.roomId),
		query
	);

	sendResponse(res, {
		statusCode: 200,
		message: "Messages fetched successfully",
		result: messages,
		meta: { limit: query.limit, hasMore, nextCursor },
	});
});

const deleteMessage = asyncHandler(async (req: Request, res: Response) => {
	const result = await messageService.deleteMessage(
		req.user!.id,
		String(req.params.id)
	);

	sendResponse(res, {
		statusCode: 200,
		message: "Message deleted successfully",
		result,
	});
});

export const messageController = { getRoomMessages, deleteMessage };
