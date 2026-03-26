import { Router } from "express";
import { playersRoutes } from "./players/players.routes.js";
import { matchesRoutes } from "./matches/matches.routes.js";
import { teamsRoutes } from "./teams/teams.routes.js";
import { getMapsHandler } from "./matches/matches.controller.js";
import { tournmentRoutes } from "./tournaments/tournaments.routes.js";
import { HudRoutes } from "./huds/huds.routes.js";
import { readGameData } from "./gsi/gsi.js";
import { cameraRoutes } from "./cameras/cameras.routes.js";
import { static as static_ } from "express";
import path from "path";
import { getControlPanelPath } from "../../helpers/pathResolver.js";
import { coachRoutes } from "./coaches/coaches.routes.js";
import { sponsorRoutes } from "./sponsor/sponsor.routes.js";
import { panelRoutes } from "./panel/panel.routes.js";
import { obsRoutes } from "./obs/obs.routes.js";
import { syncRoutes } from "./sync/sync.routes.js";

export const APIRouter = Router();

/* eslint-disable react-hooks/rules-of-hooks */
APIRouter.use("/players", playersRoutes);
APIRouter.use("/teams", teamsRoutes);
APIRouter.use("/match", matchesRoutes);
APIRouter.use("/coach", coachRoutes);
APIRouter.use("/tournament", tournmentRoutes);
APIRouter.use("/camera", cameraRoutes);
APIRouter.get("/radar/maps", getMapsHandler);
APIRouter.use("/hud", HudRoutes);
APIRouter.use("/sponsor", sponsorRoutes);
APIRouter.use("/panel", panelRoutes);
APIRouter.use("/obs", obsRoutes);
APIRouter.use("/sync", syncRoutes);
APIRouter.use("/ad", static_(path.join(getControlPanelPath(), "..", "ad")));
APIRouter.use("/brb", static_(path.join(getControlPanelPath(), "..", "brb")));
APIRouter.use("/control", static_(getControlPanelPath()));
APIRouter.get("/control", (_req, res) => {
  res.sendFile("index.html", { root: getControlPanelPath() });
});
APIRouter.post("/gsi", readGameData);
