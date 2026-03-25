import { Router } from "express";
import { saveReplay, isOBSConnected, getLastReplayPath, getOBSScenes, toggleSource, getCurrentScene } from "./obs.service.js";
import { io } from "../sockets/sockets.js";
import { getLastHighlight, getHighlights, getReplayWindow, clearHighlights } from "./replay-tracker.js";

export const obsRoutes = Router();

// GET /api/obs/status
obsRoutes.get("/status", (_req, res) => {
  res.json({ connected: isOBSConnected() });
});

// GET /api/obs/scenes — List all OBS scenes
obsRoutes.get("/scenes", async (_req, res) => {
  const scenes = await getOBSScenes();
  res.json({ scenes });
});

// POST /api/obs/replay — Save replay buffer and notify HUD
obsRoutes.post("/replay", async (_req, res) => {
  const filePath = await saveReplay();
  if (filePath) {
    res.json({ success: true, path: filePath });
  } else {
    res.status(500).json({ success: false, error: "Failed to save replay" });
  }
});

// POST /api/obs/replay/play — Play replay on HUD overlay + activate webcam
obsRoutes.post("/replay/play", async (req, res) => {
  const filePath = getLastReplayPath();
  if (!filePath) {
    res.status(404).json({ success: false, error: "No replay saved" });
    return;
  }

  const team = req.body?.team || 1; // 1 or 2
  const webcamName = team === 2 ? "WEBCAM TIME 2" : "WEBCAM TIME 1";

  try {
    // Get current scene name to toggle source in it
    const sceneName = await getCurrentScene();

    // Activate the webcam
    if (sceneName) {
      await toggleSource(sceneName, webcamName, true);
    }

    // Check for detected highlight to trim replay
    const lastHighlight = getLastHighlight();
    let startOffset = 0;
    let duration = 30;

    if (lastHighlight) {
      const window = getReplayWindow(lastHighlight);
      startOffset = window.startOffset;
      duration = window.duration;
    }

    // Notify HUD with trim info
    io.emit("replayReady", {
      path: filePath,
      timestamp: Date.now(),
      team,
      startOffset,
      duration,
      highlight: lastHighlight ? {
        type: lastHighlight.type,
        player: lastHighlight.player,
        kills: lastHighlight.kills.length,
      } : null,
    });

    // Auto-hide webcam after replay ends
    const hideAfterMs = (duration + 3) * 1000;
    setTimeout(async () => {
      if (sceneName) {
        await toggleSource(sceneName, webcamName, false);
      }
      io.emit("replayEnded", { timestamp: Date.now() });
    }, hideAfterMs);

    res.json({ success: true, team, webcam: webcamName, startOffset, duration });
  } catch (err) {
    console.error("Error playing replay:", err);
    res.status(500).json({ success: false, error: "Failed to play replay" });
  }
});

// GET /api/obs/highlights — Get detected highlights
obsRoutes.get("/highlights", (_req, res) => {
  res.json({ highlights: getHighlights() });
});

// DELETE /api/obs/highlights — Clear highlights
obsRoutes.delete("/highlights", (_req, res) => {
  clearHighlights();
  res.json({ success: true });
});

// GET /api/obs/replay/file — Serve the last replay video
obsRoutes.get("/replay/file", (_req, res) => {
  const filePath = getLastReplayPath();
  if (filePath) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: "No replay available" });
  }
});
