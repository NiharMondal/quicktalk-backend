import { z } from "zod";

const objectId = z
	.string()
	.regex(/^[0-9a-fA-F]{24}$/, "Must be a valid object id");

export const sendMessageSchema = z
	.object({
		roomId: objectId,
		content: z
			.string()
			.min(1, "Message content is required")
			.max(4000, "Message must be at most 4000 characters")
			.trim(),
		type: z.enum(["text", "image"]).default("text"),
	})
	// Image messages carry the uploaded file's URL (from POST /api/v1/upload)
	// in `content`, not arbitrary text.
	.refine((data) => data.type !== "image" || /^https?:\/\//.test(data.content), {
		message: "Image messages must reference an uploaded file URL",
		path: ["content"],
	});

// Cursor-based pagination: omit `before` for the latest page, then pass the
// returned `nextCursor` as `before` to load older messages. Stable under new
// inserts (unlike page/offset), which suits scroll-up chat history.
export const getMessagesQuerySchema = z.object({
	limit: z.coerce.number().int().min(1).max(100).default(30),
	before: objectId.optional(),
});

export const markReadSchema = z.object({
	roomId: objectId,
});
