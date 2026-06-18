"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const db_1 = __importDefault(require("./config/db"));
const env_config_1 = require("./config/env-config");
const startServer = async () => {
    try {
        await (0, db_1.default)();
        app_1.default.listen(env_config_1.envConfig.port, () => {
            console.log(`🚀 Server running on port ${env_config_1.envConfig.port}`);
        });
    }
    catch (error) {
        console.error("❌ Failed to start server:", error);
        process.exit(1);
    }
};
startServer();
