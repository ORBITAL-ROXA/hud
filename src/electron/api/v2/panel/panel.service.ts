import fs from "fs";
import path from "path";
import { app } from "electron";

export interface PanelState {
  trivia: { visible: boolean; title: string; content: string };
  boxes: { visible: boolean };
  radar: { visible: boolean };
  scoreboard: { visible: boolean };
  playerPreview: { visible: boolean; playerId: string | null };
  matchPreview: { visible: boolean; matchId: string | null };
  tournament: { visible: boolean; data: any };
  killfeed: { visible: boolean };
  overlay: { visible: boolean; type: "brb" | "interval" | "technical" | "custom"; text: string };
  mvp: { visible: boolean };
  countdown: { visible: boolean; targetTime: string };
  ad: { visible: boolean };
  brb: {
    nextMatch: string;
    nextTime: string;
    lastResults: { team1: string; team2: string; score1: number; score2: number }[];
    sponsors: string[];
    message: string;
  };
}

const defaultState: PanelState = {
  trivia: { visible: false, title: "", content: "" },
  boxes: { visible: true },
  radar: { visible: true },
  scoreboard: { visible: true },
  playerPreview: { visible: false, playerId: null },
  matchPreview: { visible: false, matchId: null },
  tournament: { visible: false, data: null },
  killfeed: { visible: true },
  overlay: { visible: false, type: "brb", text: "" },
  mvp: { visible: false },
  countdown: { visible: false, targetTime: "" },
  ad: { visible: false },
  brb: {
    nextMatch: "",
    nextTime: "",
    lastResults: [],
    sponsors: [],
    message: "VOLTAMOS JÁ",
  },
};

function getStatePath(): string {
  return path.join(app.getPath("userData"), "panelState.json");
}

export function getPanelState(): PanelState {
  try {
    const filePath = getStatePath();
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8");
      return { ...defaultState, ...JSON.parse(raw) };
    }
  } catch (err) {
    console.error("Error reading panel state:", err);
  }
  return { ...defaultState };
}

export function updatePanelState(partial: Partial<PanelState>): PanelState {
  const current = getPanelState();
  const keys = Object.keys(defaultState) as (keyof PanelState)[];
  const merged = { ...current };

  for (const key of keys) {
    if (partial[key] !== undefined) {
      (merged as any)[key] = { ...(current as any)[key], ...(partial as any)[key] };
    }
  }

  try {
    fs.writeFileSync(getStatePath(), JSON.stringify(merged, null, 2));
  } catch (err) {
    console.error("Error writing panel state:", err);
  }

  return merged;
}
