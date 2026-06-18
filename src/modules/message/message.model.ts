import { model, Schema } from "mongoose";
import { IMessageDocument } from "./message.types";

const messageSchema = new Schema<IMessageDocument>(
	{
		roomId: {
			type: Schema.Types.ObjectId,
			ref: "Room",
			required: true,
			index: true,
		},
		sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
		content: { type: String, required: true, trim: true },
		type: {
			type: String,
			enum: ["text", "image"],
			required: true,
			default: "text",
		},
		readBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
	},
	{ timestamps: true }
);

const Message = model<IMessageDocument>("Message", messageSchema);

export default Message;
