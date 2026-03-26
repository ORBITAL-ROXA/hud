import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import fs from "fs";
import path from "path";
import * as teamsData from "../teams/teams.data.js";
import * as playersData from "../players/players.data.js";
import { getTeamLogosPath } from "../../../helpers/pathResolver.js";

export const syncRoutes = Router();

/**
 * Download an image from a URL and save it locally
 * @returns The filename if successful, null if failed
 */
async function downloadLogo(url: string, teamId: string): Promise<string | null> {
  if (!url) return null;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`[Sync] Failed to download logo from ${url}: ${response.status}`);
      return null;
    }

    const contentType = response.headers.get("content-type") || "";
    let extension = ".png";
    if (contentType.includes("jpeg") || contentType.includes("jpg")) {
      extension = ".jpg";
    } else if (contentType.includes("gif")) {
      extension = ".gif";
    } else if (contentType.includes("webp")) {
      extension = ".webp";
    } else if (contentType.includes("svg")) {
      extension = ".svg";
    }

    const filename = `team_${teamId}${extension}`;
    const logosDir = getTeamLogosPath();

    // Ensure directory exists
    if (!fs.existsSync(logosDir)) {
      fs.mkdirSync(logosDir, { recursive: true });
    }

    const filePath = path.join(logosDir, filename);

    // Delete old logo files for this team (any extension)
    const existingFiles = fs.readdirSync(logosDir);
    for (const file of existingFiles) {
      if (file.startsWith(`team_${teamId}.`)) {
        fs.unlinkSync(path.join(logosDir, file));
      }
    }

    // Download and save
    const buffer = Buffer.from(await response.arrayBuffer());
    fs.writeFileSync(filePath, buffer);

    console.log(`[Sync] Downloaded logo for team ${teamId}: ${filename}`);
    return filename;
  } catch (error) {
    console.error(`[Sync] Error downloading logo for team ${teamId}:`, error);
    return null;
  }
}

// G5API Team structure
interface G5Team {
  id: number;
  name: string;
  tag: string;
  flag: string;
  logo: string | null;
  auth_name: Record<string, { name: string; captain: number; coach: number } | string>;
}

// Get G5API base URL from environment or default
const G5API_URL = process.env.G5API_URL || "https://g5api-production-998f.up.railway.app";

/**
 * GET /api/sync/g5api
 * Sync teams and players from G5API to local SQLite
 * Preserves existing player avatars (doesn't overwrite)
 */
syncRoutes.get("/g5api", async (_req: Request, res: Response) => {
  try {
    // Fetch all teams from G5API
    const teamsResponse = await fetch(`${G5API_URL}/teams`);
    if (!teamsResponse.ok) {
      res.status(502).json({ error: "Failed to fetch teams from G5API" });
      return;
    }

    const { teams } = await teamsResponse.json() as { teams: G5Team[] };

    if (!teams || !Array.isArray(teams)) {
      res.status(502).json({ error: "Invalid response from G5API" });
      return;
    }

    const results = {
      teamsCreated: 0,
      teamsUpdated: 0,
      playersCreated: 0,
      playersUpdated: 0,
      errors: [] as string[],
    };

    // Get existing teams and players for comparison
    const existingTeams = await teamsData.selectAll();
    const existingPlayers = await playersData.selectAll();

    const existingTeamIds = new Set(existingTeams.map(t => t._id));
    const existingPlayersBySteamId = new Map(existingPlayers.map(p => [p.steamid, p]));

    for (const g5team of teams) {
      const teamId = String(g5team.id);

      try {
        const existing = existingTeams.find(t => t._id === teamId);

        // Handle logo: download from G5API if available, otherwise keep existing
        let logoFilename = existing?.logo || "";
        if (g5team.logo) {
          const downloaded = await downloadLogo(g5team.logo, teamId);
          if (downloaded) {
            logoFilename = downloaded;
          }
        }

        const team: Team = {
          _id: teamId,
          name: g5team.name,
          country: g5team.flag || "",
          shortName: g5team.tag || "",
          logo: logoFilename,
          extra: {},
        };

        if (existingTeamIds.has(teamId)) {
          await teamsData.update(team);
          results.teamsUpdated++;
        } else {
          await teamsData.insert(team);
          results.teamsCreated++;
        }

        // Sync players from auth_name
        if (g5team.auth_name && typeof g5team.auth_name === "object") {
          for (const [steamId, playerInfo] of Object.entries(g5team.auth_name)) {
            try {
              // Handle both string (old format) and object (new format)
              const playerName = typeof playerInfo === "string"
                ? playerInfo
                : playerInfo.name || "Unknown";

              const existingPlayer = existingPlayersBySteamId.get(steamId);

              const player: Player = {
                _id: existingPlayer?._id || uuidv4(),
                firstName: "",
                lastName: "",
                username: playerName,
                avatar: existingPlayer?.avatar || "", // PRESERVE existing avatar
                country: g5team.flag || "",
                steamid: steamId,
                team: teamId,
                extra: {},
              };

              if (existingPlayer) {
                // Update but preserve avatar
                player.avatar = existingPlayer.avatar || "";
                await playersData.update(player);
                results.playersUpdated++;
              } else {
                // Create new player
                await playersData.insert(player);
                results.playersCreated++;
              }
            } catch (playerError) {
              const msg = playerError instanceof Error ? playerError.message : "Unknown error";
              results.errors.push(`Player ${steamId}: ${msg}`);
            }
          }
        }
      } catch (teamError) {
        const msg = teamError instanceof Error ? teamError.message : "Unknown error";
        results.errors.push(`Team ${g5team.name}: ${msg}`);
      }
    }

    res.json({
      success: true,
      message: `Sync complete: ${results.teamsCreated} teams created, ${results.teamsUpdated} updated. ${results.playersCreated} players created, ${results.playersUpdated} updated.`,
      ...results,
    });
  } catch (error) {
    console.error("[Sync] Error syncing from G5API:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    res.status(500).json({ error: `Sync failed: ${msg}` });
  }
});

/**
 * GET /api/sync/status
 * Check sync status and last sync time
 */
syncRoutes.get("/status", async (_req: Request, res: Response) => {
  try {
    const teams = await teamsData.selectAll();
    const players = await playersData.selectAll();

    res.json({
      localTeams: teams.length,
      localPlayers: players.length,
      g5apiUrl: G5API_URL,
    });
  } catch (error) {
    console.error("[Sync] Error getting status:", error);
    res.status(500).json({ error: "Failed to get sync status" });
  }
});
