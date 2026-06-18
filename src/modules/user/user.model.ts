import { model, Schema } from "mongoose";
import { IUserDocument } from "./user.types";

const userSchema = new Schema<IUserDocument>(
	{
		username: { type: String, required: true, unique: true, trim: true },
		email: {
			type: String,
			required: true,
			unique: true,
			lowercase: true,
			trim: true,
		},
		passwordHash: { type: String, required: true, select: false },
		avatarUrl: { type: String },
		isOnline: { type: Boolean, default: false },
		lastSeen: { type: Date, default: Date.now },
	},
	{ timestamps: true }
);

const User = model<IUserDocument>("User", userSchema);

export default User;
