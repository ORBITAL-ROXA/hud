import { useState } from "react";
import { MatchesTable } from "./MatchesTable";
import { MatchForm } from "./MatchForm";
import { Topbar } from "../MainPanel/Topbar";
import { useMatches } from "./useMatches";

export const MatchTypes = ["bo1", "bo3"];
export const maps = [
  "de_ancient",
  "de_anubis",
  "de_dust2",
  "de_inferno",
  "de_mirage",
  "de_nuke",
  "de_vertigo",
];

export const MatchesPage = () => {
  const [open, setOpen] = useState(false);
  const { setSelectedMatch, setIsEditing } = useMatches();

  const handleEditMatch = (match: Match) => {
    setIsEditing(true);
    setOpen(true);
    setSelectedMatch(match);
  };

  return (
    <section id="MatchPage" className="relative flex size-full flex-col gap-1">
      <Topbar header="Partidas" buttonText="Partida" openForm={setOpen} />
      <MatchForm setOpen={setOpen} open={open} />
      <MatchesTable onEdit={handleEditMatch} />
    </section>
  );
};
