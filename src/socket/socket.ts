import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import jwt, { JwtPayload } from "jsonwebtoken";
import { envConfig } from "../config/env-config";
import User from "../modules/user/user.model";
import { IJwtPayload } from "../modules/auth/auth.types";
import { registerRoomSocket } from "../modules/room/room.socket";
import { registerMessageSocket } from "../modules/message/message.socket";
import { registerPresenceSocket } from "./presence.socket";
import { userRoom } from "../modules/notification/notification.service";
import { TypedServer } from "./socket.types";

let io: TypedServer | undefined;

// Extracts a bearer token from the handshake auth payload or authorization header.
const extractToken = (raw: unknown): string | undefined => {
	if (typeof raw !== "string" || raw.length === 0) {
		return undefined;
	}
	return raw.startsWith("Bearer ") ? raw.slice(7) : raw;
};

export const initSocket = (httpServer: HttpServer): TypedServer => {
	io = new Server(httpServer, {
		cors: { origin: [envConfig.client_origin], credentials: true },
	});

	// Authenticate every connection before any event handler runs — mirrors authGuard.
	io.use(async (socket, next) => {
		try {
			const token =
				extractToken(socket.handshake.auth?.token) ??
				extractToken(socket.handshake.headers.authorization);

			if (!token) {
				return next(new Error("Access token missing"));
			}

			const decoded = jwt.verify(
				token,
				envConfig.jwt_secret
			) as JwtPayload & IJwtPayload;

			const user = await User.findById(decoded.id);

			if (!user) {
				return next(new Error("User not found"));
			}

			socket.data.user = { id: decoded.id, email: decoded.email };
			next();
		} catch (error) {
			if (error instanceof Error && error.name === "TokenExpiredError") {
				return next(new Error("Access token expired"));
			}
			if (error instanceof Error && error.name === "JsonWebTokenError") {
				return next(new Error("Invalid access token"));
			}
			next(error as Error);
		}
	});

	io.on("connection", (socket) => {
		console.log(`🔌 Socket connected: ${socket.id} (${socket.data.user.email})`);

		// Personal room for direct, room-agnostic delivery (notifications).
		socket.join(userRoom(socket.data.user.id));

		// Cross-module presence tracking + each module's own scoped events.
		registerPresenceSocket(io!, socket);
		registerRoomSocket(io!, socket);
		registerMessageSocket(io!, socket);

		socket.on("disconnect", (reason) => {
			console.log(`🔌 Socket disconnected: ${socket.id} (${reason})`);
		});
	});

	return io;
};

// Accessor for emitting from outside a connection scope (e.g. REST controllers).
export const getIO = (): TypedServer => {
	if (!io) {
		throw new Error("Socket.io has not been initialized");
	}
	return io;
};
