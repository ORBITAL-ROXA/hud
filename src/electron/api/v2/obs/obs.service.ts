import OBSWebSocket from "obs-websocket-js";
import { io } from "../sockets/sockets.js";

const obs = new OBSWebSocket();
let connected = false;
let replayPath: string | null = null;

export async function connectOBS(port = 4455, password?: string) {
  try {
    const url = `ws://localhost:${port}`;
    if (password) {
      await obs.connect(url, password);
    } else {
      await obs.connect(url);
    }
    connected = true;
    console.log("OBS WebSocket connected");
    io.emit("obsStatus", { connected: true });

    obs.on("ConnectionClosed", () => {
      connected = false;
      console.log("OBS WebSocket disconnected");
      io.emit("obsStatus", { connected: false });
      // Auto-reconnect after 5s
      setTimeout(() => connectOBS(port, password), 5000);
    });

  } catch (err) {
    connected = false;
    console.log("OBS WebSocket connection failed, retrying in 5s...");
    setTimeout(() => connectOBS(port, password), 5000);
  }
}

export function isOBSConnected() {
  return connected;
}

export async function saveReplay(): Promise<string | null> {
  if (!connected) return null;
  try {
    await obs.call("SaveReplayBuffer");
    // Wait a moment for the file to be written
    await new Promise((r) => setTimeout(r, 1500));

    // Get the last replay file from OBS output path
    const { outputActive } = await obs.call("GetReplayBufferStatus");
    if (!outputActive) return null;

    // Get the last saved replay path
    const result = await obs.call("GetLastReplayBufferReplay");
    replayPath = (result as any).savedReplayPath;
    return replayPath;
  } catch (err) {
    console.error("Error saving replay:", err);
    return null;
  }
}

export function getLastReplayPath(): string | null {
  return replayPath;
}

export async function getOBSScenes() {
  if (!connected) return [];
  try {
    const { scenes } = await obs.call("GetSceneList");
    return scenes;
  } catch {
    return [];
  }
}

export async function switchScene(sceneName: string) {
  if (!connected) return;
  try {
    await obs.call("SetCurrentProgramScene", { sceneName });
  } catch (err) {
    console.error("Error switching scene:", err);
  }
}

export async function toggleSource(sceneName: string, sourceName: string, visible: boolean) {
  if (!connected) return;
  try {
    const { sceneItemId } = await obs.call("GetSceneItemId", {
      sceneName,
      sourceName,
    });
    await obs.call("SetSceneItemEnabled", {
      sceneName,
      sceneItemId,
      sceneItemEnabled: visible,
    });
  } catch (err) {
    console.error("Error toggling source:", err);
  }
}

export async function getCurrentScene(): Promise<string | null> {
  if (!connected) return null;
  try {
    const { currentProgramSceneName } = await obs.call("GetCurrentProgramScene");
    return currentProgramSceneName;
  } catch {
    return null;
  }
}

export async function setMediaSource(sourceName: string, filePath: string) {
  if (!connected) return;
  try {
    await obs.call("SetInputSettings", {
      inputName: sourceName,
      inputSettings: {
        local_file: filePath,
        is_local_file: true,
      },
    });
    // Restart playback
    await obs.call("TriggerMediaInputAction", {
      inputName: sourceName,
      mediaAction: "OBS_WEBSOCKET_MEDIA_INPUT_ACTION_RESTART",
    });
  } catch (err) {
    console.error("Error setting media source:", err);
  }
}

export async function getMediaDuration(sourceName: string): Promise<number> {
  if (!connected) return 0;
  try {
    const { mediaDuration } = await obs.call("GetMediaInputStatus", {
      inputName: sourceName,
    });
    return (mediaDuration as number) || 0;
  } catch {
    return 0;
  }
}
