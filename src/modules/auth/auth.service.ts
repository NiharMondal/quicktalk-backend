import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import CustomError from "../../lib/CustomError";
import { envConfig } from "../../config/env-config";
import { IUserDocument } from "../user/user.types";
import { IJwtPayload, TLoginInput, TRegisterInput } from "./auth.types";
import User from "../user/user.model";

const SALT_ROUNDS = 10;

const generateToken = (payload: IJwtPayload) => {
	const options: SignOptions = {
		expiresIn: envConfig.jwt_expires_in as SignOptions["expiresIn"],
	};
	return jwt.sign(payload, envConfig.jwt_secret, options);
};

const sanitizeUser = (user: IUserDocument) => {
	const obj = user.toObject() as Record<string, unknown>;
	delete obj.passwordHash;
	return obj;
};

const registerUser = async (payload: TRegisterInput) => {
	const existing = await User.findOne({
		$or: [{ email: payload.email }, { username: payload.username }],
	});

	if (existing) {
		throw new CustomError(
			409,
			"User with this email or username already exists"
		);
	}

	const passwordHash = await bcrypt.hash(payload.password, SALT_ROUNDS);

	const user = await User.create({
		username: payload.username,
		email: payload.email,
		passwordHash,
		avatarUrl: payload.avatarUrl,
	});

	const token = generateToken({ id: user._id.toString(), email: user.email });

	return { user: sanitizeUser(user), token };
};

const loginUser = async (payload: TLoginInput) => {
	const user = await User.findOne({ email: payload.email }).select(
		"+passwordHash"
	);

	if (!user) {
		throw new CustomError(401, "Invalid email or password");
	}

	const isMatch = await bcrypt.compare(payload.password, user.passwordHash);

	if (!isMatch) {
		throw new CustomError(401, "Invalid email or password");
	}

	const token = generateToken({ id: user._id.toString(), email: user.email });

	return { user: sanitizeUser(user), token };
};

const getCurrentUser = async (userId: string) => {
	const user = await User.findById(userId);

	if (!user) {
		throw new CustomError(404, "User not found");
	}

	return user;
};

const logoutUser = async (userId: string) => {
	await User.findByIdAndUpdate(userId, {
		isOnline: false,
		lastSeen: new Date(),
	});
};

export const authService = {
	registerUser,
	loginUser,
	getCurrentUser,
	logoutUser,
};
