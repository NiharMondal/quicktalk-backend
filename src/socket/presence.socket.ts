import User from "../modules/user/user.model";
import { TypedServer, TypedSocket } from "./socket.types";

// userId -> set of that user's live socket ids. A user may have several tabs or
// devices open at once, so we only mark them online on the first connection and
// offline when the last one drops. Note: this is per-process in-memory state; a
// multi-instance deployment would need a shared store (e.g. the Redis adapter).
const onlineUsers = new Map<string, Set<string>>();

const handleConnect = async (
	io: TypedServer,
	userId: string,
	socketId: string
) => {
	const sockets = onlineUsers.get(userId) ?? new Set<string>();
	const wasOffline = sockets.size === 0;

	sockets.add(socketId);
	onlineUsers.set(userId, sockets);

	// Only the first connection flips presence and notifies others.
	if (wasOffline) {
		await User.findByIdAndUpdate(userId, { isOnline: true });
		io.emit("user_online", { userId });
	}
};

const handleDisconnect = async (
	io: TypedServer,
	userId: string,
	socketId: string
) => {
	const sockets = onlineUsers.get(userId);

	if (!sockets) return;

	sockets.delete(socketId);

	// Still online elsewhere — nothing to broadcast.
	if (sockets.size > 0) return;

	onlineUsers.delete(userId);
	await User.findByIdAndUpdate(userId, {
		isOnline: false,
		lastSeen: new Date(),
	});
	io.emit("user_offline", { userId });
};

// Registers presence tracking for one connection. Cross-module concern, so it
// lives here rather than inside a feature module.
export const registerPresenceSocket = (
	io: TypedServer,
	socket: TypedSocket
) => {
	const userId = socket.data.user.id;

	void handleConnect(io, userId, socket.id);

	socket.on("disconnect", () => {
		void handleDisconnect(io, userId, socket.id);
	});
};

// Snapshot of currently-online user ids (e.g. for a REST presence endpoint).
export const getOnlineUserIds = (): string[] => [...onlineUsers.keys()];
