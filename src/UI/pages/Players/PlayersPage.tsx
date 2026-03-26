import { useState } from "react";
import PlayerSilhouette from "../../assets/player_silhouette.webp";
import { PlayerForm } from "./PlayersForm";
import { Topbar } from "../MainPanel/Topbar";
import { PlayersTable } from "./PlayersTable";
import { apiUrl } from "../../api/api";
import { usePlayers } from "../../hooks";

export const PlayersPage = () => {
  const [open, setOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const { fetchPlayers } = usePlayers();

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage("");
    try {
      const res = await fetch(`${apiUrl}/sync/g5api`);
      const data = await res.json();
      if (data.success) {
        setSyncMessage(`✓ ${data.playersCreated} criados, ${data.playersUpdated} atualizados`);
        fetchPlayers(); // Refresh list
      } else {
        setSyncMessage(`✗ ${data.error || "Erro ao sincronizar"}`);
      }
    } catch (err) {
      setSyncMessage("✗ Falha na conexão com G5API");
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMessage(""), 5000);
    }
  };

  return (
    <section className="relative flex size-full flex-col gap-1">
      <Topbar header="Jogadores" buttonText="Jogador" openForm={setOpen} />
      <div className="flex items-center gap-3 px-4 py-2 border-b border-border bg-background-secondary">
        <button
          onClick={handleSync}
          disabled={syncing}
          className="noDrag flex items-center gap-2 rounded bg-primary/20 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary/30 disabled:opacity-50"
        >
          {syncing ? (
            <>
              <span className="animate-spin">⟳</span> Sincronizando...
            </>
          ) : (
            <>↻ Sync G5API</>
          )}
        </button>
        {syncMessage && (
          <span className={`text-xs ${syncMessage.startsWith("✓") ? "text-green-400" : "text-red-400"}`}>
            {syncMessage}
          </span>
        )}
        <span className="ml-auto text-xs text-text-secondary">
          Foto de broadcast é mantida local (edite individualmente)
        </span>
      </div>
      <PlayersTable setOpenState={setOpen} />
      <PlayerForm open={open} setOpen={setOpen} />
    </section>
  );
};

export { PlayerSilhouette };
