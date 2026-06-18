import { Router } from "express";
import { validateRequest } from "../../middleware/validate-request.middleware";
import { authGuard } from "../../middleware/auth-guard.middleware";
import { roomController } from "./room.controller";
import { createDirectRoomSchema, createRoomSchema } from "./room.schema";

const roomRoutes = Router();

// Every room endpoint requires an authenticated user.
roomRoutes.use(authGuard());

roomRoutes.post("/", validateRequest(createRoomSchema), roomController.createRoom);
roomRoutes.post(
	"/direct",
	validateRequest(createDirectRoomSchema),
	roomController.createDirectRoom
);
roomRoutes.get("/", roomController.getUserRooms);
roomRoutes.get("/:id", roomController.getRoom);
roomRoutes.post("/:id/join", roomController.joinRoom);

export default roomRoutes;
