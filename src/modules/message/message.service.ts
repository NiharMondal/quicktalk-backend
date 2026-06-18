import { Types } from "mongoose";
import CustomError from "../../lib/CustomError";
import { roomService } from "../room/room.service";
import Message from "./message.model";
import { TGetMessagesQuery, TSendMessageInput } from "./message.types";

// Fields exposed when populating a message sender — never the passwordHash.
const SENDER_FIELDS = "username email avatarUrl isOnline lastSeen";

const assertValidId = (id: string) => {
	if (!Types.ObjectId.isValid(id)) {
		throw new CustomError(400, "Invalid id");
	}
};

const createMessage = async (senderId: string, payload: TSendMessageInput) => {
	const isMember = await roomService.isRoomMember(senderId, payload.roomId);

	if (!isMember) {
		throw new CustomError(403, "You are not a member of this room");
	}

	const message = await Message.create({
		roomId: payload.roomId,
		sender: senderId,
		content: payload.content,
		type: payload.type,
		// The sender has implicitly read their own message.
		readBy: [senderId],
	});

	await message.populate("sender", SENDER_FIELDS);

	return message;
};

const getRoomMessages = async (
	userId: string,
	roomId: string,
	query: TGetMessagesQuery
) => {
	const isMember = await roomService.isRoomMember(userId, roomId);

	if (!isMember) {
		throw new CustomError(403, "You are not a member of this room");
	}

	// Cursor on _id: it's unique and monotonic with insertion order, so it
	// avoids the createdAt-tie and offset-shift problems of skip/limit.
	const filter: Record<string, unknown> = { roomId };

	if (query.before) {
		filter._id = { $lt: new Types.ObjectId(query.before) };
	}

	// Fetch one extra to detect whether older messages remain.
	const docs = await Message.find(filter)
		.populate("sender", SENDER_FIELDS)
		.sort({ _id: -1 })
		.limit(query.limit + 1);

	const hasMore = docs.length > query.limit;
	const page = hasMore ? docs.slice(0, query.limit) : docs;

	// The oldest message in this batch is the cursor for the next (older) page.
	const nextCursor =
		hasMore && page.length > 0
			? page[page.length - 1]._id.toString()
			: null;

	// Return oldest → newest so the client can append directly to the view.
	const messages = page.reverse();

	return { messages, hasMore, nextCursor };
};

// Marks every message in the room not yet read by this user as read, and
// returns the ids that were newly marked (empty if there was nothing new).
const markRoomRead = async (userId: string, roomId: string) => {
	const isMember = await roomService.isRoomMember(userId, roomId);

	if (!isMember) {
		throw new CustomError(403, "You are not a member of this room");
	}

	const unread = await Message.find({
		roomId,
		readBy: { $ne: userId },
	}).select("_id");

	const ids = unread.map((m) => m._id);

	if (ids.length > 0) {
		await Message.updateMany(
			{ _id: { $in: ids } },
			{ $addToSet: { readBy: userId } }
		);
	}

	return ids.map((id) => id.toString());
};

const deleteMessage = async (userId: string, messageId: string) => {
	assertValidId(messageId);

	const message = await Message.findById(messageId);

	if (!message) {
		throw new CustomError(404, "Message not found");
	}

	if (message.sender.toString() !== userId) {
		throw new CustomError(403, "You can only delete your own messages");
	}

	await message.deleteOne();

	return message._id;
};

export const messageService = {
	createMessage,
	getRoomMessages,
	markRoomRead,
	deleteMessage,
};
