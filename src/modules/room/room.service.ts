import { Types } from "mongoose";
import CustomError from "../../lib/CustomError";
import User from "../user/user.model";
import Room from "./room.model";
import { TCreateRoomInput } from "./room.types";

// Fields exposed when populating room members — never the passwordHash.
const MEMBER_FIELDS = "username email avatarUrl isOnline lastSeen";

const assertValidId = (roomId: string) => {
	if (!Types.ObjectId.isValid(roomId)) {
		throw new CustomError(400, "Invalid room id");
	}
};

const createRoom = async (creatorId: string, payload: TCreateRoomInput) => {
	// Direct (1-on-1) rooms have membership/dedup invariants that the generic
	// create path can't enforce — they must go through createDirectRoom.
	if (payload.type === "direct") {
		throw new CustomError(
			400,
			"Use POST /rooms/direct to start a direct conversation"
		);
	}

	// The creator is always a member, regardless of the members list sent.
	const members = new Set<string>(payload.members);
	members.add(creatorId);

	const room = await Room.create({
		name: payload.name,
		type: payload.type,
		members: [...members],
		createdBy: creatorId,
	});

	await room.populate("members", MEMBER_FIELDS);

	return room;
};

// Opens the 1-on-1 room between the creator and the target user. Idempotent:
// returns the existing direct room for the pair if one already exists, so a
// pair never accumulates duplicate conversations.
const createDirectRoom = async (creatorId: string, targetUserId: string) => {
	assertValidId(targetUserId);

	if (targetUserId === creatorId) {
		throw new CustomError(400, "Cannot start a direct conversation with yourself");
	}

	const target = await User.findById(targetUserId).select("username");

	if (!target) {
		throw new CustomError(404, "User not found");
	}

	// A direct room is uniquely identified by its exact two-member set.
	const existing = await Room.findOne({
		type: "direct",
		members: { $all: [creatorId, targetUserId], $size: 2 },
	});

	if (existing) {
		await existing.populate("members", MEMBER_FIELDS);
		return existing;
	}

	const creator = await User.findById(creatorId).select("username");

	const room = await Room.create({
		// Direct rooms have no user-facing name (clients render the other
		// member); store a readable label for admin/debugging only.
		name: `${creator?.username ?? "user"} & ${target.username}`,
		type: "direct",
		members: [creatorId, targetUserId],
		createdBy: creatorId,
	});

	await room.populate("members", MEMBER_FIELDS);

	return room;
};

const getUserRooms = async (userId: string) => {
	return Room.find({ members: userId })
		.populate("members", MEMBER_FIELDS)
		.sort({ updatedAt: -1 });
};

const getRoomById = async (userId: string, roomId: string) => {
	assertValidId(roomId);

	const room = await Room.findById(roomId);

	if (!room) {
		throw new CustomError(404, "Room not found");
	}

	const isMember = room.members.some((m) => m.toString() === userId);

	if (!isMember) {
		throw new CustomError(403, "You are not a member of this room");
	}

	await room.populate("members", MEMBER_FIELDS);

	return room;
};

// Lightweight membership check for the socket/message layers — no population.
const isRoomMember = async (userId: string, roomId: string) => {
	assertValidId(roomId);

	const exists = await Room.exists({ _id: roomId, members: userId });

	return Boolean(exists);
};

const joinRoom = async (userId: string, roomId: string) => {
	assertValidId(roomId);

	const room = await Room.findById(roomId);

	if (!room) {
		throw new CustomError(404, "Room not found");
	}

	if (room.type === "direct") {
		throw new CustomError(403, "Cannot join a direct room");
	}

	const alreadyMember = room.members.some((m) => m.toString() === userId);

	if (!alreadyMember) {
		room.members.push(new Types.ObjectId(userId));
		await room.save();
	}

	await room.populate("members", MEMBER_FIELDS);

	return room;
};

export const roomService = {
	createRoom,
	createDirectRoom,
	getUserRooms,
	getRoomById,
	isRoomMember,
	joinRoom,
};
