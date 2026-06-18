import { roomService } from "./room.service";
import { TypedServer, TypedSocket } from "../../socket/socket.types";

// Registers the room-scoped realtime events (join / leave) for one connection.
export const registerRoomSocket = (_io: TypedServer, socket: TypedSocket) => {
	socket.on("join_room", async ({ roomId }, ack) => {
		try {
			const isMember = await roomService.isRoomMember(
				socket.data.user.id,
				roomId
			);

			if (!isMember) {
				throw new Error("You are not a member of this room");
			}

			await socket.join(roomId);
			ack?.({ success: true, message: "Joined room" });
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Failed to join room";
			ack?.({ success: false, message });
			socket.emit("error_occurred", { event: "join_room", message });
		}
	});

	socket.on("leave_room", ({ roomId }) => {
		socket.leave(roomId);
	});

	// Typing events are high-frequency and non-persisted. We only relay them
	// for rooms this socket has actually joined (membership was verified at
	// join time), so no per-keystroke DB lookup is needed. Broadcast goes to
	// the rest of the room via socket.to(...), which excludes the sender.
	socket.on("typing_start", ({ roomId }) => {
		if (!socket.rooms.has(roomId)) return;
		socket.to(roomId).emit("user_typing", {
			userId: socket.data.user.id,
			roomId,
		});
	});

	socket.on("typing_stop", ({ roomId }) => {
		if (!socket.rooms.has(roomId)) return;
		socket.to(roomId).emit("user_stopped_typing", {
			userId: socket.data.user.id,
			roomId,
		});
	});
};
