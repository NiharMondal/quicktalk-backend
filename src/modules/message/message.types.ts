import { Document, Types } from "mongoose";
import { z } from "zod";
import {
	getMessagesQuerySchema,
	markReadSchema,
	sendMessageSchema,
} from "./message.schema";

export type TMessageType = "text" | "image";

export interface IMessage {
	roomId: Types.ObjectId;
	sender: Types.ObjectId;
	content: string;
	type: TMessageType;
	readBy: Types.ObjectId[];
}

export interface IMessageDocument extends IMessage, Document {
	_id: Types.ObjectId;
	createdAt: Date;
	updatedAt: Date;
}

export type TSendMessageInput = z.infer<typeof sendMessageSchema>;
export type TGetMessagesQuery = z.infer<typeof getMessagesQuerySchema>;
export type TMarkReadInput = z.infer<typeof markReadSchema>;
