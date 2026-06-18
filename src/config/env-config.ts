import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
	PORT: z.coerce.number().default(8080),
	MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
	JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
	JWT_EXPIRES_IN: z.string().default("7d"),
	CLIENT_ORIGIN: z.string().default("http://localhost:3000"),
	CLOUDINARY_CLOUD_NAME: z.string().min(1, "CLOUDINARY_CLOUD_NAME is required"),
	CLOUDINARY_API_KEY: z.string().min(1, "CLOUDINARY_API_KEY is required"),
	CLOUDINARY_API_SECRET: z.string().min(1, "CLOUDINARY_API_SECRET is required"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
	console.error("❌ Invalid environment variables:");
	console.error(parsed.error.issues);
	process.exit(1);
}

export const envConfig = {
	port: parsed.data.PORT,
	mongodb_uri: parsed.data.MONGODB_URI,
	jwt_secret: parsed.data.JWT_SECRET,
	jwt_expires_in: parsed.data.JWT_EXPIRES_IN,
	client_origin: parsed.data.CLIENT_ORIGIN,
	cloudinary_cloud_name: parsed.data.CLOUDINARY_CLOUD_NAME,
	cloudinary_api_key: parsed.data.CLOUDINARY_API_KEY,
	cloudinary_api_secret: parsed.data.CLOUDINARY_API_SECRET,
};
