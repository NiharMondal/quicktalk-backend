import { createServer } from "http";
import app from "./app";
import connectDB from "./config/db";
import { envConfig } from "./config/env-config";
import { initSocket } from "./socket/socket";

const startServer = async () => {
	try {
		await connectDB();

		// Express handles HTTP; Socket.io shares the same underlying server.
		const httpServer = createServer(app);
		initSocket(httpServer);

		httpServer.listen(envConfig.port, () => {
			console.log(`🚀 Server running on port ${envConfig.port}`);
		});
	} catch (error) {
		console.error("❌ Failed to start server:", error);
		process.exit(1);
	}
};

startServer();
