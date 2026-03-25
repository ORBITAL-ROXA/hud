import { useEffect, useState } from "react";
import { ButtonContained, Container, Dialog } from "../../components";
import { useMatches } from "./useMatches";
import { useTeams } from "../../hooks";
import { apiUrl } from "../../api/api";
import { maps } from "./MatchPage";

interface MatchFormProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const generateVetos = (matchType: "bo1" | "bo3", selectedMaps: string[]): Veto[] => {
  const count = matchType === "bo1" ? 1 : 3;
  return Array(count)
    .fill(null)
    .map((_, i) => ({
      teamId: "",
      mapName: selectedMaps[i] || "",
      side: "NO",
      type: "pick" as const,
      reverseSide: false,
      mapEnd: false,
    }));
};

export const MatchForm = ({ open, setOpen }: MatchFormProps) => {
  const {
    isEditing,
    selectedMatch,
    setCurrentMatch,
    createMatch,
    updateMatch,
    setIsEditing,
    setSelectedMatch,
  } = useMatches();
  const { teams } = useTeams();

  const [matchType, setMatchType] = useState<"bo1" | "bo3">("bo1");
  const [leftTeamId, setLeftTeamId] = useState<string | null>(null);
  const [leftTeamWins, setLeftTeamWins] = useState<number>(0);
  const [rightTeamId, setRightTeamId] = useState<string | null>(null);
  const [rightTeamWins, setRightTeamWins] = useState<number>(0);
  const [selectedMaps, setSelectedMaps] = useState<string[]>([""]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const leftTeam = teams.find((team) => team._id === leftTeamId);
  const rightTeam = teams.find((team) => team._id === rightTeamId);

  const mapCount = matchType === "bo1" ? 1 : 3;

  // Sync selectedMaps length with matchType
  useEffect(() => {
    setSelectedMaps((prev) => {
      if (prev.length < mapCount) return [...prev, ...Array(mapCount - prev.length).fill("")];
      if (prev.length > mapCount) return prev.slice(0, mapCount);
      return prev;
    });
  }, [matchType]);

  useEffect(() => {
    if (isEditing && selectedMatch) {
      setLeftTeamId(selectedMatch.left.id);
      setRightTeamId(selectedMatch.right.id);
      setLeftTeamWins(selectedMatch.left.wins);
      setRightTeamWins(selectedMatch.right.wins);
      setMatchType(selectedMatch.matchType === "bo3" ? "bo3" : "bo1");
      setSelectedMaps(
        selectedMatch.vetos.map((v) => v.mapName || ""),
      );
      setCurrentMatch(selectedMatch);
    } else {
      handleReset();
    }
  }, [isEditing, selectedMatch]);

  const handleMapChange = (index: number, value: string) => {
    setSelectedMaps((prev) => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
  };

  const validateForm = () => {
    setErrorMessage("");
    if (!leftTeamId || !rightTeamId) {
      setErrorMessage("Selecione os dois times.");
      return false;
    }
    if (leftTeamId === rightTeamId) {
      setErrorMessage("Os times devem ser diferentes.");
      return false;
    }
    if (selectedMaps.some((m) => !m)) {
      setErrorMessage(`Selecione ${mapCount === 1 ? "o mapa" : "os 3 mapas"}.`);
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);

    const newMatch: Match = {
      id: selectedMatch?.id || "",
      left: { id: leftTeamId, wins: leftTeamWins },
      right: { id: rightTeamId, wins: rightTeamWins },
      matchType: matchType,
      current: selectedMatch ? selectedMatch.current : false,
      vetos: isEditing && selectedMatch ? selectedMatch.vetos : generateVetos(matchType, selectedMaps),
    };

    try {
      if (isEditing && selectedMatch) {
        await updateMatch(selectedMatch.id, newMatch);
      } else if (createMatch) {
        await createMatch(newMatch);
      }
    } catch (error) {
      console.error("Error creating/updating match:", error);
    } finally {
      setOpen(false);
      handleReset();
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    handleReset();
    setOpen(false);
  };

  const handleReset = () => {
    setIsEditing(false);
    setSelectedMatch(null);
    setLeftTeamId(null);
    setRightTeamId(null);
    setCurrentMatch(null);
    setMatchType("bo1");
    setLeftTeamWins(0);
    setRightTeamWins(0);
    setSelectedMaps([""]);
    setErrorMessage("");
  };

  return (
    <Dialog onClose={handleCancel} open={open}>
      <div className="flex flex-1 border-b border-border">
        <h3 className="px-6 py-4 font-heading text-base font-semibold uppercase tracking-wider">
          {isEditing
            ? `Editando: ${leftTeam?.name} vs ${rightTeam?.name}`
            : "Criar Partida"}
        </h3>
      </div>
      <Container>
        <div className="flex flex-1 flex-col gap-8 overflow-y-auto p-6">
          {/* Teams */}
          <div className="flex items-center justify-center gap-6">
            <div className="flex flex-col items-center gap-2">
              {leftTeam && (
                <img
                  src={`${apiUrl}/teams/logo/${leftTeam._id}`}
                  alt={leftTeam.name}
                  className="size-16 rounded object-contain"
                />
              )}
              <select
                value={leftTeamId || ""}
                onChange={(e) => setLeftTeamId(e.target.value)}
                className="w-48"
              >
                <option value="" disabled>
                  Time 1
                </option>
                {teams.map((team) => (
                  <option key={team._id} value={team._id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>

            <span className="font-heading text-2xl font-bold tracking-wider text-primary-light">
              VS
            </span>

            <div className="flex flex-col items-center gap-2">
              {rightTeam && (
                <img
                  src={`${apiUrl}/teams/logo/${rightTeam._id}`}
                  alt={rightTeam.name}
                  className="size-16 rounded object-contain"
                />
              )}
              <select
                value={rightTeamId || ""}
                onChange={(e) => setRightTeamId(e.target.value)}
                className="w-48"
              >
                <option value="" disabled>
                  Time 2
                </option>
                {teams.map((team) => (
                  <option key={team._id} value={team._id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Match Type Toggle */}
          <div className="flex flex-col items-center gap-2">
            <label className="font-heading text-xs font-semibold uppercase tracking-widest text-text-secondary">
              Formato
            </label>
            <div className="flex overflow-hidden rounded border border-border">
              <button
                type="button"
                onClick={() => setMatchType("bo1")}
                className={`noDrag px-6 py-2 font-heading text-sm font-semibold uppercase tracking-wider transition-colors ${
                  matchType === "bo1"
                    ? "bg-primary text-white shadow-glow-purple"
                    : "bg-background-secondary text-text-secondary hover:bg-background-light"
                }`}
              >
                BO1
              </button>
              <button
                type="button"
                onClick={() => setMatchType("bo3")}
                className={`noDrag px-6 py-2 font-heading text-sm font-semibold uppercase tracking-wider transition-colors ${
                  matchType === "bo3"
                    ? "bg-primary text-white shadow-glow-purple"
                    : "bg-background-secondary text-text-secondary hover:bg-background-light"
                }`}
              >
                BO3
              </button>
            </div>
          </div>

          {/* Map Selection */}
          <div className="flex flex-col items-center gap-3">
            <label className="font-heading text-xs font-semibold uppercase tracking-widest text-text-secondary">
              {mapCount === 1 ? "Mapa" : "Mapas"}
            </label>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {selectedMaps.map((map, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  {mapCount > 1 && (
                    <span className="font-mono text-xs text-text-disabled">
                      Mapa {i + 1}
                    </span>
                  )}
                  <select
                    value={map}
                    onChange={(e) => handleMapChange(i, e.target.value)}
                    className="w-44"
                  >
                    <option value="" disabled>
                      Selecionar
                    </option>
                    {maps.map((m) => (
                      <option
                        key={m}
                        value={m}
                        disabled={selectedMaps.includes(m) && selectedMaps[i] !== m}
                      >
                        {m.replace("de_", "").charAt(0).toUpperCase() +
                          m.replace("de_", "").slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Wins (only when editing) */}
          {isEditing && (
            <div className="flex items-center justify-center gap-6">
              <div className="flex flex-col items-center gap-1">
                <label className="font-heading text-xs font-semibold uppercase tracking-widest text-text-secondary">
                  {leftTeam?.name || "Time 1"}
                </label>
                <input
                  type="number"
                  min={0}
                  className="h-10 w-16 rounded text-center font-mono text-lg"
                  value={leftTeamWins}
                  onChange={(e) => setLeftTeamWins(Number(e.target.value || 0))}
                />
              </div>
              <span className="pt-5 text-text-secondary">x</span>
              <div className="flex flex-col items-center gap-1">
                <label className="font-heading text-xs font-semibold uppercase tracking-widest text-text-secondary">
                  {rightTeam?.name || "Time 2"}
                </label>
                <input
                  type="number"
                  min={0}
                  className="h-10 w-16 rounded text-center font-mono text-lg"
                  value={rightTeamWins}
                  onChange={(e) => setRightTeamWins(Number(e.target.value || 0))}
                />
              </div>
            </div>
          )}

          {/* Info */}
          <div className="rounded border border-border bg-background-secondary p-3 text-center text-xs text-text-secondary">
            Lados decididos na faca. Vetos gerenciados pelo sistema externo.
          </div>
        </div>
      </Container>

      {/* Footer */}
      <div className="flex w-full items-center justify-between border-t border-border p-4">
        <div>
          {errorMessage && (
            <p className="text-sm text-red-400">{errorMessage}</p>
          )}
        </div>
        <div className="flex gap-2">
          {isEditing && (
            <ButtonContained onClick={handleCancel} className="bg-background-light hover:bg-background-hover">
              Cancelar
            </ButtonContained>
          )}
          <ButtonContained onClick={handleReset} className="bg-background-light hover:bg-background-hover">
            Resetar
          </ButtonContained>
          {isSubmitting ? (
            <ButtonContained disabled>Enviando...</ButtonContained>
          ) : (
            <ButtonContained onClick={handleSubmit}>
              {isEditing ? "Salvar" : "Criar"}
            </ButtonContained>
          )}
        </div>
      </div>
    </Dialog>
  );
};
