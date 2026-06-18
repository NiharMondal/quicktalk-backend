import { Request, Response } from "express";
import asyncHandler from "../../utils/async-handler";
import sendResponse from "../../utils/send-response";
import { notificationService } from "./notification.service";

const getUnread = asyncHandler(async (req: Request, res: Response) => {
	const result = await notificationService.getUnreadSummary(req.user!.id);

	sendResponse(res, {
		statusCode: 200,
		message: "Unread summary fetched successfully",
		result,
	});
});

export const notificationController = { getUnread };
