export type TNotificationType = "message";

export interface INotification {
	type: TNotificationType;
	roomId: string;
	messageId: string;
	sender: string;
	preview: string;
	createdAt: Date;
}

export interface IUnreadRoomSummary {
	roomId: string;
	unreadCount: number;
	lastMessageAt: Date;
}
