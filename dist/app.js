"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
require("./types");
const routes_1 = __importDefault(require("./routes"));
const not_found_middleware_1 = __importDefault(require("./middleware/not-found.middleware"));
const global_error_middleware_1 = __importDefault(require("./middleware/global-error.middleware"));
const env_config_1 = require("./config/env-config");
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.use((0, cors_1.default)({ credentials: true, origin: [env_config_1.envConfig.client_origin] }));
app.use("/api/v1", routes_1.default);
app.use(not_found_middleware_1.default); // not found-route error
app.use(global_error_middleware_1.default); // global error handler
exports.default = app;
