import { Router } from "express";
import { validateRequest } from "../../middleware/validate-request.middleware";
import { authGuard } from "../../middleware/auth-guard.middleware";
import { authController } from "./auth.controller";
import { loginSchema, registerSchema } from "./auth.schema";

const authRoutes = Router();

authRoutes.post(
	"/register",
	validateRequest(registerSchema),
	authController.register
);
authRoutes.post("/login", validateRequest(loginSchema), authController.login);
authRoutes.get("/me", authGuard(), authController.getMe);
authRoutes.post("/logout", authGuard(), authController.logout);

export default authRoutes;
