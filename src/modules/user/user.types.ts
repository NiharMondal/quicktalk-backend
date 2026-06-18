import { Document, Types } from "mongoose";

export interface IUser {
	username: string;
	email: string;
	passwordHash: string;
	avatarUrl?: string;
	isOnline: boolean;
	lastSeen: Date;
}

export interface IUserDocument extends IUser, Document {
	_id: Types.ObjectId;
	createdAt: Date;
	updatedAt: Date;
}
