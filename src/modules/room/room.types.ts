import { Document, Types } from "mongoose";
import { z } from "zod";
import { createDirectRoomSchema, createRoomSchema } from "./room.schema";

export type TRoomType = "direct" | "group";

export interface IRoom {
	name: string;
	type: TRoomType;
	members: Types.ObjectId[];
	createdBy: Types.ObjectId;
}

export interface IRoomDocument extends IRoom, Document {
	_id: Types.ObjectId;
	createdAt: Date;
	updatedAt: Date;
}

export type TCreateRoomInput = z.infer<typeof createRoomSchema>;
export type TCreateDirectRoomInput = z.infer<typeof createDirectRoomSchema>;
