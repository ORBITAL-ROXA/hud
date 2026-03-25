import { Router } from "express";
import { getPanelState, updatePanelState } from "./panel.service.js";
import { io } from "../sockets/sockets.js";

export const panelRoutes = Router();

panelRoutes.get("/", (_req, res) => {
  const state = getPanelState();
  res.json(state);
});

panelRoutes.put("/", (req, res) => {
  const newState = updatePanelState(req.body);
  io.emit("panelUpdate", newState);
  res.json(newState);
});
