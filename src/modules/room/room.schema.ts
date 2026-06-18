import { z } from "zod";

const objectId = z
	.string()
	.regex(/^[0-9a-fA-F]{24}$/, "Must be a valid object id");

export const createRoomSchema = z.object({
	name: z
		.string()
		.min(1, "Room name is required")
		.max(80, "Room name must be at most 80 characters")
		.trim(),
	type: z.enum(["direct", "group"]).default("group"),
	members: z.array(objectId).default([]),
});

// Direct (1-on-1) rooms are opened with just the other participant's id.
export const createDirectRoomSchema = z.object({
	userId: objectId,
});
