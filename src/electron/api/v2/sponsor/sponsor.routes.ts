import { Router } from "express";
import { sponsorStorage } from "../../../configs/multer.js";
import { getSponsorPath } from "../../../helpers/index.js";
import path from "path";
import fs from "fs";

export const sponsorRoutes = Router();

// GET /api/sponsor — returns the sponsor image
sponsorRoutes.get("/", (_req, res) => {
  const sponsorDir = getSponsorPath();
  try {
    const files = fs.readdirSync(sponsorDir);
    const image = files.find(f => /\.(png|jpg|jpeg|gif|webp|svg)$/i.test(f));
    if (image) {
      res.sendFile(path.join(sponsorDir, image));
    } else {
      res.status(404).json({ error: "No sponsor image" });
    }
  } catch {
    res.status(404).json({ error: "No sponsor image" });
  }
});

// POST /api/sponsor — upload a sponsor image (replaces existing)
sponsorRoutes.post("/", sponsorStorage.single("logo"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  // Remove old sponsor files (keep only the new one)
  const sponsorDir = getSponsorPath();
  const files = fs.readdirSync(sponsorDir);
  for (const f of files) {
    if (f !== req.file.filename) {
      fs.unlinkSync(path.join(sponsorDir, f));
    }
  }
  res.json({ success: true, filename: req.file.filename });
});

// DELETE /api/sponsor — remove sponsor image
sponsorRoutes.delete("/", (_req, res) => {
  const sponsorDir = getSponsorPath();
  try {
    const files = fs.readdirSync(sponsorDir);
    for (const f of files) {
      fs.unlinkSync(path.join(sponsorDir, f));
    }
    res.json({ success: true });
  } catch {
    res.json({ success: true });
  }
});
