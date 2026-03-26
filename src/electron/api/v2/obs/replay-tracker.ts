import { io } from "../sockets/sockets.js";
import { saveReplay, isOBSConnected } from "./obs.service.js";

export interface KillEvent {
  timestamp: number;       // Date.now() when kill happened
  killer: string;          // killer name
  killerSteamId: string;   // killer steamid
  killerTeam: string;      // CT or T
  victim: string;          // victim name
  headshot: boolean;
  weapon: string;
}

export interface Highlight {
  type: "3k" | "4k" | "ace" | "clutch" | "1v2" | "1v3" | "1v4" | "1v5";
  player: string;
  playerTeam: string;
  kills: KillEvent[];
  startTime: number;       // timestamp of first kill
  endTime: number;         // timestamp of last kill
  round: number;
}

// Track kills per round per player
let currentRoundKills: Map<string, KillEvent[]> = new Map();
let currentRound = 0;
let roundPhase = "";
let highlights: Highlight[] = [];
let replayBufferStartTime = Date.now(); // when buffer started recording

// Track alive players for clutch detection
let ctAlive = 5;
let tAlive = 5;

// Track clutch state (when it started)
let clutchState: {
  active: boolean;
  player: string;
  playerSteamId: string;
  playerTeam: string;
  enemyCountAtStart: number;
} | null = null;

export function resetRound() {
  currentRoundKills.clear();
  ctAlive = 5;
  tAlive = 5;
  clutchState = null;
}

export function getHighlights(): Highlight[] {
  return highlights;
}

export function getLastHighlight(): Highlight | null {
  return highlights.length > 0 ? highlights[highlights.length - 1] : null;
}

export function clearHighlights() {
  highlights = [];
}

export function updateReplayBufferStart() {
  replayBufferStartTime = Date.now();
}

// Calculate how many seconds ago a timestamp was
function secondsAgo(timestamp: number): number {
  return (Date.now() - timestamp) / 1000;
}

// Process GSI data to detect kills and highlights
export function processGSIForReplay(data: any) {
  if (!data) return;

  const map = data.map;
  const round = data.round;
  const allplayers = data.allplayers;

  if (!map) return;

  // Track round changes
  const newRound = map.round || 0;
  if (newRound !== currentRound) {
    // New round - check for highlights from previous round
    analyzeRound();
    resetRound();
    currentRound = newRound;
  }

  // Track round phase
  if (round && round.phase) {
    roundPhase = round.phase;
  }

  // Count alive players
  if (allplayers) {
    let ct = 0, t = 0;
    Object.values(allplayers).forEach((player: any) => {
      if (player.state && player.state.health > 0) {
        if (player.team === "CT") ct++;
        else if (player.team === "T") t++;
      }
    });
    ctAlive = ct;
    tAlive = t;
  }
}

// Called from GSI kill event
export function registerKill(killer: string, killerSteamId: string, killerTeam: string, victim: string, headshot: boolean, weapon: string) {
  const kill: KillEvent = {
    timestamp: Date.now(),
    killer,
    killerSteamId,
    killerTeam,
    victim,
    headshot,
    weapon,
  };

  const existing = currentRoundKills.get(killerSteamId) || [];
  existing.push(kill);
  currentRoundKills.set(killerSteamId, existing);

  // Check for instant highlights (multi-kills in quick succession)
  checkInstantHighlight(killerSteamId, killer, killerTeam);
}

function checkInstantHighlight(steamId: string, playerName: string, team: string) {
  const kills = currentRoundKills.get(steamId) || [];
  const killCount = kills.length;

  // Detect clutch situations - check if this player is in a 1vX situation
  const isInClutch = (team === "CT" && ctAlive === 1 && tAlive > 1) ||
                     (team === "T" && tAlive === 1 && ctAlive > 1);

  // Start tracking clutch if not already tracking
  if (isInClutch && (!clutchState || clutchState.playerSteamId !== steamId)) {
    const enemyCount = team === "CT" ? tAlive : ctAlive;
    clutchState = {
      active: true,
      player: playerName,
      playerSteamId: steamId,
      playerTeam: team,
      enemyCountAtStart: enemyCount,
    };
  }

  let highlightType: Highlight["type"] | null = null;

  if (killCount >= 5) highlightType = "ace";
  else if (killCount >= 4) highlightType = "4k";
  else if (killCount >= 3) highlightType = "3k";

  // Clutch win detection - use saved enemy count from when clutch started
  if (clutchState && clutchState.playerSteamId === steamId && clutchState.active) {
    const enemyAlive = team === "CT" ? tAlive : ctAlive;
    if (enemyAlive === 0) {
      // Won the clutch! Use the count from when clutch started
      const enemyCount = clutchState.enemyCountAtStart;
      if (enemyCount >= 5) highlightType = "1v5";
      else if (enemyCount >= 4) highlightType = "1v4";
      else if (enemyCount >= 3) highlightType = "1v3";
      else if (enemyCount >= 2) highlightType = "1v2";
      // Mark clutch as resolved
      clutchState.active = false;
    }
  }

  if (highlightType && kills.length >= 3) {
    const highlight: Highlight = {
      type: highlightType,
      player: playerName,
      playerTeam: team,
      kills: [...kills],
      startTime: kills[0].timestamp,
      endTime: kills[kills.length - 1].timestamp,
      round: currentRound,
    };

    // Avoid duplicates for same round/player
    const existing = highlights.findIndex(h => h.round === currentRound && h.player === playerName);
    if (existing >= 0) {
      highlights[existing] = highlight; // Update with more kills
    } else {
      highlights.push(highlight);
    }

    // Notify mobile panel
    io.emit("highlightDetected", {
      type: highlightType,
      player: playerName,
      team: team,
      kills: killCount,
      round: currentRound,
    });

    // Auto-save replay for significant highlights (ace, 4k, 1v3+)
    const significantHighlights = ["ace", "4k", "1v3", "1v4", "1v5"];
    if (significantHighlights.includes(highlightType) && isOBSConnected()) {
      // Wait a moment for the action to complete, then save
      setTimeout(async () => {
        try {
          await saveReplay();
          console.log(`[Replay] Auto-saved replay for ${highlightType} by ${playerName}`);
        } catch (err) {
          console.error("[Replay] Failed to auto-save:", err);
        }
      }, 2000);
    }
  }
}

function analyzeRound() {
  // End of round - check all players for 3k+
  currentRoundKills.forEach((kills, steamId) => {
    if (kills.length >= 3) {
      checkInstantHighlight(steamId, kills[0].killer, kills[0].killerTeam);
    }
  });
}

// Calculate the replay window for a highlight
export function getReplayWindow(highlight: Highlight): { startOffset: number; duration: number } {
  const bufferDuration = 30; // 30 seconds buffer
  const now = Date.now();
  const bufferStart = now - (bufferDuration * 1000);

  // Add padding: 3s before first kill, 2s after last kill
  const replayStart = highlight.startTime - 3000;
  const replayEnd = highlight.endTime + 2000;

  // Calculate offset from start of buffer
  const startOffset = Math.max(0, (replayStart - bufferStart) / 1000);
  const duration = Math.min((replayEnd - replayStart) / 1000, bufferDuration);

  return { startOffset, duration };
}
