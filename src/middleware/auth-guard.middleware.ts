import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import CustomError from "../lib/CustomError";
import { envConfig } from "../config/env-config";
import User from "../modules/user/user.model";
import { IJwtPayload } from "../modules/auth/auth.types";

export const authGuard = () => {
	return async (req: Request, res: Response, next: NextFunction) => {
		try {
			const authHeader = req.headers.authorization;

			if (!authHeader) {
				throw new CustomError(401, "Access token missing");
			}

			const token = authHeader.startsWith("Bearer ")
				? authHeader.slice(7)
				: authHeader;

			const decoded = jwt.verify(
				token,
				envConfig.jwt_secret
			) as JwtPayload & IJwtPayload;

			const user = await User.findById(decoded.id);

			if (!user) {
				throw new CustomError(401, "User not found");
			}

			req.user = { id: decoded.id, email: decoded.email };

			next();
		} catch (error) {
			if (error instanceof Error && error.name === "TokenExpiredError") {
				next(new CustomError(401, "Access token expired"));
			} else if (
				error instanceof Error &&
				error.name === "JsonWebTokenError"
			) {
				next(new CustomError(401, "Invalid access token"));
			} else {
				next(error);
			}
		}
	};
};
