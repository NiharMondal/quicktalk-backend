import { ZodError } from "zod";
import { messageService } from "./message.service";
import { markReadSchema, sendMessageSchema } from "./message.schema";
import { notificationService } from "../notification/notification.service";
import { TypedServer, TypedSocket } from "../../socket/socket.types";

const toErrorMessage = (error: unknown, fallback: string): string => {
	if (error instanceof ZodError) {
		return error.issues.map((i) => i.message).join(", ");
	}
	return error instanceof Error ? error.message : fallback;
};

// Registers the message-scoped realtime events (send) for one connection.
export const registerMessageSocket = (
	io: TypedServer,
	socket: TypedSocket
) => {
	socket.on("send_message", async (payload, ack) => {
		try {
			// Sockets bypass validateRequest middleware, so validate here.
			const data = sendMessageSchema.parse(payload);

			const message = await messageService.createMessage(
				socket.data.user.id,
				data
			);

			// Fan out to everyone currently in the room (including the sender).
			io.to(data.roomId).emit("message_received", { message });

			// Notify members who aren't viewing the room. Fire-and-forget: a
			// notification failure must not fail the (already sent) message.
			void notificationService
				.notifyNewMessage(io, message, socket.data.user.id)
				.catch((err) =>
					console.error("notifyNewMessage failed:", err)
				);

			ack?.({ success: true, message: "Message sent" });
		} catch (error) {
			const message = toErrorMessage(error, "Failed to send message");
			ack?.({ success: false, message });
			socket.emit("error_occurred", { event: "send_message", message });
		}
	});

	socket.on("mark_read", async (payload, ack) => {
		try {
			const { roomId } = markReadSchema.parse(payload);

			const messageIds = await messageService.markRoomRead(
				socket.data.user.id,
				roomId
			);

			// Only notify the room when something actually changed, so senders
			// can update their read receipts without needless broadcasts.
			if (messageIds.length > 0) {
				io.to(roomId).emit("messages_read", {
					userId: socket.data.user.id,
					roomId,
					messageIds,
				});
			}

			ack?.({ success: true, message: "Messages marked as read" });
		} catch (error) {
			const message = toErrorMessage(error, "Failed to mark as read");
			ack?.({ success: false, message });
			socket.emit("error_occurred", { event: "mark_read", message });
		}
	});
};
