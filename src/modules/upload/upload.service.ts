import { UploadApiResponse } from "cloudinary";
import cloudinary from "../../config/cloudinary";
import CustomError from "../../lib/CustomError";
import { IUploadResult } from "./upload.types";

const UPLOAD_FOLDER = "chat-app";

// Streams an in-memory buffer to Cloudinary and resolves with the stored asset.
const streamUpload = (buffer: Buffer): Promise<UploadApiResponse> =>
	new Promise((resolve, reject) => {
		const stream = cloudinary.uploader.upload_stream(
			{ folder: UPLOAD_FOLDER, resource_type: "image" },
			(error, result) => {
				if (error) return reject(error);
				if (!result) {
					return reject(new Error("Empty response from Cloudinary"));
				}
				resolve(result);
			}
		);
		stream.end(buffer);
	});

const uploadImage = async (buffer: Buffer): Promise<IUploadResult> => {
	try {
		const result = await streamUpload(buffer);

		return {
			// secure_url is the https URL persisted to the DB on the message.
			url: result.secure_url,
			publicId: result.public_id,
			format: result.format,
			bytes: result.bytes,
			width: result.width,
			height: result.height,
		};
	} catch (error) {
		const message =
			error instanceof Error ? error.message : "Image upload failed";
		throw new CustomError(502, `Cloudinary upload failed: ${message}`);
	}
};

export const uploadService = { uploadImage };
