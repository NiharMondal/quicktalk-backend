import express, { Application } from "express";
import cors from "cors";
import "./types";
import rootRoutes from "./routes";
import notFoundRoute from "./middleware/not-found.middleware";
import globalErrorHandler from "./middleware/global-error.middleware";
import { envConfig } from "./config/env-config";

const app: Application = express();

app.use(express.json());
app.use(cors({ credentials: true, origin: [envConfig.client_origin] }));
app.use("/api/v1", rootRoutes);

app.use(notFoundRoute); // not found-route error
app.use(globalErrorHandler); // global error handler

export default app;
