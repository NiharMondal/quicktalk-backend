import { Types } from "mongoose";
import Room from "../room/room.model";
import Message from "../message/message.model";
import { IMessageDocument } from "../message/message.types";
import { TypedServer } from "../../socket/socket.types";
import { IUnreadRoomSummary } from "./notification.types";

// Each connection joins this personal room so we can push notifications to a
// user no matter which chat room they currently have open.
export const userRoom = (userId: string) => `user:${userId}`;

const previewOf = (message: IMessageDocument): string =>
	message.type === "image" ? "📷 Image" : message.content.slice(0, 120);

// Pushes a new-message notification to every room member except the sender and
// anyone currently viewing the room (they already received `message_received`).
// Fire-and-forget from the caller's perspective: failures are logged, never thrown.
const notifyNewMessage = async (
	io: TypedServer,
	message: IMessageDocument,
	senderId: string
) => {
	const roomId = message.roomId.toString();

	const room = await Room.findById(roomId).select("members");
	if (!room) return;

	// User ids whose sockets are currently in the room (i.e. actively viewing).
	const socketsInRoom = await io.in(roomId).fetchSockets();
	const viewing = new Set(socketsInRoom.map((s) => s.data.user.id));

	for (const member of room.members) {
		const memberId = member.toString();
		if (memberId === senderId || viewing.has(memberId)) continue;

		io.to(userRoom(memberId)).emit("notification", {
			type: "message",
			roomId,
			messageId: message._id.toString(),
			sender: senderId,
			preview: previewOf(message),
			createdAt: message.createdAt,
		});
	}
};

// Per-room unread counts for a user, derived from message read receipts. This
// is the persistent backbone behind notification badges — it survives reconnects
// without a separate notifications collection.
const getUnreadSummary = async (
	userId: string
): Promise<IUnreadRoomSummary[]> => {
	const objectId = new Types.ObjectId(userId);

	const rooms = await Room.find({ members: userId }).select("_id");
	const roomIds = rooms.map((r) => r._id);

	return Message.aggregate<IUnreadRoomSummary>([
		// A message is unread for the user if their id is not in `readBy`
		// (their own messages already include them, so they're excluded).
		{ $match: { roomId: { $in: roomIds }, readBy: { $ne: objectId } } },
		{
			$group: {
				_id: "$roomId",
				unreadCount: { $sum: 1 },
				lastMessageAt: { $max: "$createdAt" },
			},
		},
		{
			$project: {
				_id: 0,
				roomId: "$_id",
				unreadCount: 1,
				lastMessageAt: 1,
			},
		},
		{ $sort: { lastMessageAt: -1 } },
	]);
};

export const notificationService = {
	notifyNewMessage,
	getUnreadSummary,
};
