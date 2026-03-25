/* eslint-disable react-hooks/rules-of-hooks */
import { Router, static as static_ } from "express";
import path from "path";
import { getHudPath, getOrbitalHudPath } from "../../../helpers/pathResolver.js";
export const HudRoutes = Router();

/* ================== GETs ===================== */

// Orbital HUD (new)
HudRoutes.use("/orbital", static_(getOrbitalHudPath()));
HudRoutes.get("/orbital", (__req, res) => {
  res.status(200).sendFile(path.join(getOrbitalHudPath(), "index.html"));
});

// Default HUD (legacy)
HudRoutes.use(static_(getHudPath()));
HudRoutes.get("/", (__req, res) => {
  res.status(200).sendFile(path.join(getHudPath(), "index.html"));
});

/* ================== POSTs ===================== */

/* ================== PUTs ===================== */
