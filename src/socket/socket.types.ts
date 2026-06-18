import { Server, Socket } from "socket.io";
import { IJwtPayload } from "../modules/auth/auth.types";
import { IMessageDocument, TSendMessageInput } from "../modules/message/message.types";
import { INotification } from "../modules/notification/notification.types";

// Acknowledgement returned to the emitting client for request-style events.
export type TSocketAck = {
	success: boolean;
	message: string;
};

// Events the server emits to clients.
export interface ServerToClientEvents {
	message_received: (data: { message: IMessageDocument }) => void;
	messages_read: (data: {
		userId: string;
		roomId: string;
		messageIds: string[];
	}) => void;
	user_typing: (data: { userId: string; roomId: string }) => void;
	user_stopped_typing: (data: { userId: string; roomId: string }) => void;
	user_online: (data: { userId: string }) => void;
	user_offline: (data: { userId: string }) => void;
	notification: (data: INotification) => void;
	error_occurred: (data: { event: string; message: string }) => void;
}

// Events clients emit to the server.
export interface ClientToServerEvents {
	join_room: (
		data: { roomId: string },
		ack?: (res: TSocketAck) => void
	) => void;
	leave_room: (data: { roomId: string }) => void;
	send_message: (
		data: TSendMessageInput,
		ack?: (res: TSocketAck) => void
	) => void;
	mark_read: (
		data: { roomId: string },
		ack?: (res: TSocketAck) => void
	) => void;
	typing_start: (data: { roomId: string }) => void;
	typing_stop: (data: { roomId: string }) => void;
}

export interface InterServerEvents {}

// Per-connection state populated by the auth middleware.
export interface SocketData {
	user: IJwtPayload;
}

export type TypedServer = Server<
	ClientToServerEvents,
	ServerToClientEvents,
	InterServerEvents,
	SocketData
>;

export type TypedSocket = Socket<
	ClientToServerEvents,
	ServerToClientEvents,
	InterServerEvents,
	SocketData
>;
