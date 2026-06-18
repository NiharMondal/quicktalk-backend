import { Request, Response } from "express";
import asyncHandler from "../../utils/async-handler";
import sendResponse from "../../utils/send-response";
import CustomError from "../../lib/CustomError";
import { uploadService } from "./upload.service";

const uploadImage = asyncHandler(async (req: Request, res: Response) => {
	if (!req.file) {
		throw new CustomError(400, "No file uploaded (expected field 'file')");
	}

	const result = await uploadService.uploadImage(req.file.buffer);

	sendResponse(res, {
		statusCode: 201,
		message: "File uploaded successfully",
		result,
	});
});

export const uploadController = { uploadImage };
