import { NextFunction, Request, Response } from "express";
import multer from "multer";
import CustomError from "../lib/CustomError";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = [
	"image/jpeg",
	"image/png",
	"image/gif",
	"image/webp",
];

// Keep the file in memory so we can stream the buffer straight to Cloudinary —
// nothing is ever written to local disk.
const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: MAX_FILE_SIZE },
	fileFilter: (_req, file, cb) => {
		if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
			cb(null, true);
		} else {
			cb(
				new CustomError(
					400,
					"Only image files (jpeg, png, gif, webp) are allowed"
				)
			);
		}
	},
}).single("file");

// Wraps multer so its own errors become CustomErrors with proper status codes
// instead of falling through to the generic 500 handler.
export const uploadSingleImage = (
	req: Request,
	res: Response,
	next: NextFunction
) => {
	upload(req, res, (err: unknown) => {
		if (err instanceof multer.MulterError) {
			if (err.code === "LIMIT_FILE_SIZE") {
				return next(new CustomError(400, "File must be at most 5MB"));
			}
			return next(new CustomError(400, err.message));
		}
		if (err) {
			return next(err);
		}
		next();
	});
};
