import { Router } from "express";
import { authGuard } from "../../middleware/auth-guard.middleware";
import { notificationController } from "./notification.controller";

const notificationRoutes = Router();

// Every notification endpoint requires an authenticated user.
notificationRoutes.use(authGuard());

notificationRoutes.get("/unread", notificationController.getUnread);

export default notificationRoutes;
