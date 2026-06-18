import { Router } from "express";
import { routesArray } from "./routes-array";

const rootRoutes = Router();

routesArray.forEach((el) => rootRoutes.use(el.path, el.route));

export default rootRoutes;