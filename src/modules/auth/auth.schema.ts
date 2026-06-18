import { z } from "zod";

export const registerSchema = z.object({
	username: z
		.string()
		.min(3, "Username must be at least 3 characters")
		.max(30, "Username must be at most 30 characters")
		.trim(),
	email: z.email("A valid email is required"),
	password: z
		.string()
		.min(6, "Password must be at least 6 characters")
		.max(100, "Password must be at most 100 characters"),
	avatarUrl: z.url("avatarUrl must be a valid URL").optional(),
});

export const loginSchema = z.object({
	email: z.email("A valid email is required"),
	password: z.string().min(1, "Password is required"),
});
