import { useState } from "react";
import { TeamsTable } from "./TeamsTable";
import { TeamsForm } from "./TeamForm";
import { Topbar } from "../MainPanel/Topbar";
import { apiUrl } from "../../api/api";
import { useTeams } from "../../hooks";

export const TeamsPage = () => {
  const [open, setOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const { fetchTeams } = useTeams();

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage("");
    try {
      const res = await fetch(`${apiUrl}/sync/g5api`);
      const data = await res.json();
      if (data.success) {
        setSyncMessage(`✓ ${data.message}`);
        fetchTeams(); // Refresh list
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
    <div className="relative flex size-full flex-col">
      <Topbar header="Times" buttonText="Time" openForm={setOpen} />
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
          Importa times e jogadores do site (fotos mantidas localmente)
        </span>
      </div>
      <TeamsForm open={open} setOpen={setOpen} />
      <TeamsTable setOpenState={setOpen} />
    </div>
  );
};
