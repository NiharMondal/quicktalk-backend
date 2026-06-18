import mongoose from "mongoose";
import { envConfig } from "./env-config";

const connectDB = async () => {
	await mongoose.connect(envConfig.mongodb_uri);
	console.log("✅ MongoDB connected");
};

export default connectDB;
