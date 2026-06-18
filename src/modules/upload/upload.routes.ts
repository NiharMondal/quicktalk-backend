import { Router } from "express";
import { authGuard } from "../../middleware/auth-guard.middleware";
import { uploadSingleImage } from "../../middleware/upload.middleware";
import { uploadController } from "./upload.controller";

const uploadRoutes = Router();

// Uploads require an authenticated user.
uploadRoutes.use(authGuard());

// multipart/form-data with a single `file` field.
uploadRoutes.post("/", uploadSingleImage, uploadController.uploadImage);

export default uploadRoutes;
