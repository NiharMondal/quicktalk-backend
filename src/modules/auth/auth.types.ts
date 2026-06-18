import { z } from "zod";
import { loginSchema, registerSchema } from "./auth.schema";

export interface IJwtPayload {
	id: string;
	email: string;
}

export type TRegisterInput = z.infer<typeof registerSchema>;
export type TLoginInput = z.infer<typeof loginSchema>;
