"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.routesArray = void 0;
const auth_routes_1 = __importDefault(require("../modules/auth/auth.routes"));
// import here route
exports.routesArray = [{ path: "/auth", route: auth_routes_1.default }];
