import { Router } from "express";
import { authGuard } from "../../middleware/auth-guard.middleware";
import { messageController } from "./message.controller";

const messageRoutes = Router();

// Every message endpoint requires an authenticated user.
messageRoutes.use(authGuard());

messageRoutes.get("/:roomId", messageController.getRoomMessages);
messageRoutes.delete("/:id", messageController.deleteMessage);

export default messageRoutes;
