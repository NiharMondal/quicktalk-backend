import authRoutes from "../modules/auth/auth.routes";
import roomRoutes from "../modules/room/room.routes";
import messageRoutes from "../modules/message/message.routes";
import uploadRoutes from "../modules/upload/upload.routes";
import notificationRoutes from "../modules/notification/notification.routes";

// import here route
export const routesArray = [
	{ path: "/auth", route: authRoutes },
	{ path: "/rooms", route: roomRoutes },
	{ path: "/messages", route: messageRoutes },
	{ path: "/upload", route: uploadRoutes },
	{ path: "/notifications", route: notificationRoutes },
];
