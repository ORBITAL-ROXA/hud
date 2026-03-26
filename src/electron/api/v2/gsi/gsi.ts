import { Request, Response } from "express";
import { CSGOGSI, CSGORaw, Score } from "csgogsi";
import { io } from "../sockets/sockets.js";
import { selectAllSteamids } from "../coaches/coaches.data.js";
import { selectCurrent, update } from "../matches/matches.data.js";
import { processGSIForReplay, registerKill } from "../obs/replay-tracker.js";

// Match interface for type safety
interface Veto {
  mapName: string;
  reverseSide: boolean;
  winner?: string;
  mapEnd: boolean;
  score?: Record<string, number>;
}

interface MatchSide {
  id: string;
  wins: number;
}

interface Match {
  id: string;
  current: boolean;
  left: MatchSide;
  right: MatchSide;
  matchType: "bo1" | "bo2" | "bo3" | "bo5";
  vetos: Veto[];
}

export const GSI = new CSGOGSI();
GSI.regulationMR = 12;
GSI.overtimeMR = 3;

let lastGsiTimestamp = 0;
let lastMapName = "";

export const getLastGsiTimestamp = () => lastGsiTimestamp;

// Track previous player stats to detect kills
let prevPlayerKills: Map<string, number> = new Map();

// Validate GSI data has required fields
function isValidGSIData(data: any): data is CSGORaw {
  if (!data || typeof data !== "object") return false;
  // CS2 GSI always has provider with appid 730
  if (data.provider && data.provider.appid !== 730) return false;
  return true;
}

export const readGameData = async (req: Request, res: Response) => {
  const data = req.body;

  // Validate GSI data
  if (!isValidGSIData(data)) {
    res.sendStatus(400);
    return;
  }

  lastGsiTimestamp = Date.now();
  const coaches = await selectAllSteamids();
  fixGSIData(data, coaches);

  // Reset kill tracking on map change (prevents memory leak and false positives)
  const currentMapName = data.map?.name || "";
  if (currentMapName && currentMapName !== lastMapName) {
    prevPlayerKills.clear();
    lastMapName = currentMapName;
  }

  // Detect kills by comparing round_kills
  if (data.allplayers) {
    Object.entries(data.allplayers).forEach(([steamId, player]: [string, any]) => {
      if (!player || !player.state) return;
      const prevKills = prevPlayerKills.get(steamId) ?? -1;
      const currentKills = player.state.round_kills || 0;

      if (prevKills >= 0 && currentKills > prevKills) {
        // New kill detected
        registerKill(
          player.name || "Unknown",
          steamId,
          player.team || "CT",
          "", // victim not available directly from GSI allplayers
          (player.state.round_killhs || 0) > (prevPlayerKills.get(steamId + "_hs") || 0),
          "" // weapon not directly available
        );
        prevPlayerKills.set(steamId + "_hs", player.state.round_killhs || 0);
      }
      prevPlayerKills.set(steamId, currentKills);
    });
  }

  // Reset kill tracking on new round (freezetime)
  if (data.round && data.round.phase === "freezetime") {
    prevPlayerKills.clear();
  }

  // Process GSI data for replay highlight detection
  processGSIForReplay(data);

  GSI.digest(data);
  io.emit("update", data);
  res.sendStatus(200);
};

const fixGSIData = (data: CSGORaw, coaches: string[]) => {
  if (data.player) {
    data.player.observer_slot =
      data.player.observer_slot !== undefined && data.player.observer_slot === 9
        ? 0
        : (data.player.observer_slot || 0) + 1;
  }

  if (data.allplayers) {
    Object.entries(data.allplayers).forEach(([id, player]) => {
      if (player && !coaches.includes(id)) {
        player.observer_slot =
          player.observer_slot === 9 ? 0 : (player.observer_slot || 0) + 1;
      } else {
        if (data.allplayers) {
          delete data.allplayers[id];
        }
      }
    });
  }
};

GSI.on("intermissionEnd", async () => {
  const match = (await selectCurrent()) as Match | null;
  if (!match) return;

  const map = GSI.current?.map;
  if (!map || !map.team_ct || !map.team_t) return;

  const ct = map.team_ct.score || 0;
  const t = map.team_t.score || 0;
  const total = ct + t;

  // Determine whether this intermission is a side-switching halftime
  const regulationHalftime = total === GSI.regulationMR;
  const regulationEndTotal = GSI.regulationMR * 2; // e.g., 24

  let shouldSwitch = false;
  if (regulationHalftime) {
    shouldSwitch = true;
  } else if (total > regulationEndTotal) {
    const otRoundsPlayed = total - regulationEndTotal;
    const otBlock = GSI.overtimeMR * 2;
    if (otRoundsPlayed % otBlock === GSI.overtimeMR) {
      shouldSwitch = true;
    }
  }

  if (!shouldSwitch) {
    return;
  }

  const { vetos } = match;
  const updatedVetos = vetos.map((veto) =>
    veto.mapName === map.name
      ? { ...veto, reverseSide: !veto.reverseSide }
      : veto,
  );
  match.vetos = updatedVetos;
  await update(match as any);
  io.emit("match", true);
});


GSI.on("matchEnd", async (score: Score) => {
  const match = (await selectCurrent()) as Match | null;
  if (!match) return;
  const mapName = score.map.name.substring(score.map.name.lastIndexOf("/") + 1);

  const { vetos } = match;
  const isReversed = vetos.find(
    (veto) => veto.mapName === mapName && veto.reverseSide,
  );

  vetos.forEach((veto) => {
    if (
      veto.mapName !== mapName ||
      !score.map.team_ct.id ||
      !score.map.team_t.id
    ) {
      return;
    }
    veto.winner =
      score.map.team_ct.score > score.map.team_t.score
        ? score.map.team_ct.id
        : score.map.team_t.id;
    if (isReversed) {
      veto.winner =
        score.map.team_ct.score > score.map.team_t.score
          ? score.map.team_t.id
          : score.map.team_ct.id;
    }

    veto.mapEnd = true;
    veto.score = {
      [score.map.team_ct.id]: score.map.team_ct.score,
      [score.map.team_t.id]: score.map.team_t.score,
    };
  });

  if (match.left.id === score.winner.id) {
    if (isReversed) {
      match.right.wins++;
    } else {
      match.left.wins++;
    }
  } else if (match.right.id === score.winner.id) {
    if (isReversed) {
      match.left.wins++;
    } else {
      match.right.wins++;
    }
  }
  match.vetos = vetos;
  await update(match as any);
  io.emit("match", true);
});
