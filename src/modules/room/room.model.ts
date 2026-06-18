import { model, Schema } from "mongoose";
import { IRoomDocument } from "./room.types";

const roomSchema = new Schema<IRoomDocument>(
	{
		name: { type: String, required: true, trim: true },
		type: {
			type: String,
			enum: ["direct", "group"],
			required: true,
			default: "group",
		},
		members: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
		createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
	},
	{ timestamps: true }
);

const Room = model<IRoomDocument>("Room", roomSchema);

export default Room;
