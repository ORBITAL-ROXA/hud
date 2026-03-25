import { useState, useEffect } from "react";
import { Topbar } from "../MainPanel/Topbar";
import { apiUrl } from "../../api/api";

interface PanelState {
  trivia: { visible: boolean; title: string; content: string };
  boxes: { visible: boolean };
  radar: { visible: boolean };
  scoreboard: { visible: boolean };
  killfeed: { visible: boolean };
  overlay: { visible: boolean; type: "brb" | "interval" | "technical" | "custom"; text: string };
  mvp: { visible: boolean };
  countdown: { visible: boolean; targetTime: string };
  playerPreview: { visible: boolean; playerId: string | null };
  matchPreview: { visible: boolean; matchId: string | null };
  tournament: { visible: boolean; data: any };
}

const defaultState: PanelState = {
  trivia: { visible: false, title: "", content: "" },
  boxes: { visible: true },
  radar: { visible: true },
  scoreboard: { visible: true },
  killfeed: { visible: true },
  overlay: { visible: false, type: "brb", text: "" },
  mvp: { visible: false },
  countdown: { visible: false, targetTime: "" },
  playerPreview: { visible: false, playerId: null },
  matchPreview: { visible: false, matchId: null },
  tournament: { visible: false, data: null },
};

export const ControlPage = () => {
  const [panel, setPanel] = useState<PanelState>(defaultState);
  const [countdownMinutes, setCountdownMinutes] = useState(5);

  useEffect(() => {
    fetch(`${apiUrl}/panel`)
      .then((res) => (res.ok ? res.json() : defaultState))
      .then(setPanel)
      .catch(() => {});
  }, []);

  const update = async (partial: Partial<PanelState>) => {
    try {
      const res = await fetch(`${apiUrl}/panel`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partial),
      });
      if (res.ok) setPanel(await res.json());
    } catch (err) {
      console.error("Error updating panel:", err);
    }
  };

  const toggleField = (key: keyof PanelState) => {
    const current = panel[key] as { visible: boolean };
    update({ [key]: { ...current, visible: !current.visible } });
  };

  const startCountdown = () => {
    const target = new Date(Date.now() + countdownMinutes * 60000).toISOString();
    update({ countdown: { visible: true, targetTime: target } });
  };

  return (
    <section className="relative flex size-full flex-col gap-1">
      <Topbar header="Controle HUD" />
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">

        {/* Overlay (BRB/Interval) */}
        <div className="rounded border border-border bg-background-secondary p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-heading text-sm font-semibold uppercase tracking-wider">
              Tela de Pausa
            </h4>
            <button
              onClick={() => update({ overlay: { ...panel.overlay, visible: !panel.overlay.visible } })}
              className={`noDrag rounded px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider transition-colors ${
                panel.overlay.visible
                  ? "bg-red-500 text-white"
                  : "border border-border bg-background-light text-text-secondary hover:bg-background-hover"
              }`}
            >
              {panel.overlay.visible ? "AO VIVO — Desativar" : "Ativar"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["brb", "interval", "technical", "custom"] as const).map((type) => (
              <button
                key={type}
                onClick={() => update({ overlay: { ...panel.overlay, type, visible: panel.overlay.visible } })}
                className={`noDrag rounded px-4 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
                  panel.overlay.type === type
                    ? "bg-primary text-white shadow-glow-purple"
                    : "border border-border bg-background-light text-text-secondary hover:bg-background-hover"
                }`}
              >
                {{ brb: "Voltamos Já", interval: "Intervalo", technical: "Pausa Técnica", custom: "Custom" }[type]}
              </button>
            ))}
          </div>
          {panel.overlay.type === "custom" && (
            <input
              type="text"
              placeholder="Texto personalizado"
              value={panel.overlay.text}
              onChange={(e) => setPanel({ ...panel, overlay: { ...panel.overlay, text: e.target.value } })}
              onBlur={() => update({ overlay: panel.overlay })}
              className="mt-2 w-full"
            />
          )}
        </div>

        {/* Countdown */}
        <div className="rounded border border-border bg-background-secondary p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-heading text-sm font-semibold uppercase tracking-wider">
              Countdown
            </h4>
            {panel.countdown.visible ? (
              <button
                onClick={() => update({ countdown: { visible: false, targetTime: "" } })}
                className="noDrag rounded bg-red-500 px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-white transition-colors"
              >
                Parar
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={countdownMinutes}
                  onChange={(e) => setCountdownMinutes(Number(e.target.value) || 1)}
                  className="h-8 w-16 rounded text-center font-mono text-sm"
                />
                <span className="text-xs text-text-secondary">min</span>
                <button
                  onClick={startCountdown}
                  className="noDrag rounded bg-primary px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-white shadow-glow-purple transition-colors hover:bg-primary-dark"
                >
                  Iniciar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* MVP */}
        <div className="rounded border border-border bg-background-secondary p-4">
          <div className="flex items-center justify-between">
            <h4 className="font-heading text-sm font-semibold uppercase tracking-wider">
              MVP do Mapa
            </h4>
            <button
              onClick={() => toggleField("mvp")}
              className={`noDrag rounded px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider transition-colors ${
                panel.mvp.visible
                  ? "bg-primary text-white shadow-glow-purple"
                  : "border border-border bg-background-light text-text-secondary hover:bg-background-hover"
              }`}
            >
              {panel.mvp.visible ? "Visível" : "Mostrar MVP"}
            </button>
          </div>
        </div>

        {/* Toggle grid */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <ToggleCard label="Player Boxes" active={panel.boxes.visible} onClick={() => toggleField("boxes")} />
          <ToggleCard label="Scoreboard" active={panel.scoreboard.visible} onClick={() => toggleField("scoreboard")} />
          <ToggleCard label="Killfeed" active={panel.killfeed.visible} onClick={() => toggleField("killfeed")} />
          <ToggleCard label="Radar" active={panel.radar.visible} onClick={() => toggleField("radar")} />
        </div>

        {/* Trivia */}
        <div className="rounded border border-border bg-background-secondary p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-heading text-sm font-semibold uppercase tracking-wider">Trivia</h4>
            <button
              onClick={() => update({ trivia: { ...panel.trivia, visible: !panel.trivia.visible } })}
              className={`noDrag rounded px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider transition-colors ${
                panel.trivia.visible
                  ? "bg-primary text-white shadow-glow-purple"
                  : "border border-border bg-background-light text-text-secondary hover:bg-background-hover"
              }`}
            >
              {panel.trivia.visible ? "Visível" : "Oculto"}
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <input
              type="text"
              placeholder="Título"
              value={panel.trivia.title}
              onChange={(e) => setPanel({ ...panel, trivia: { ...panel.trivia, title: e.target.value } })}
              onBlur={() => update({ trivia: panel.trivia })}
              className="w-full"
            />
            <input
              type="text"
              placeholder="Conteúdo"
              value={panel.trivia.content}
              onChange={(e) => setPanel({ ...panel, trivia: { ...panel.trivia, content: e.target.value } })}
              onBlur={() => update({ trivia: panel.trivia })}
              className="w-full"
            />
            <button
              onClick={() => update({ trivia: { ...panel.trivia, visible: true } })}
              className="noDrag mt-1 w-fit rounded bg-primary px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-white shadow-glow-purple transition-colors hover:bg-primary-dark"
            >
              Enviar Trivia
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};

interface ToggleCardProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

const ToggleCard = ({ label, active, onClick }: ToggleCardProps) => (
  <button
    onClick={onClick}
    className={`noDrag flex flex-col items-center gap-2 rounded border p-4 transition-colors ${
      active
        ? "border-primary bg-primary/10 shadow-glow-purple"
        : "border-border bg-background-secondary hover:bg-background-light"
    }`}
  >
    <div
      className={`size-3 rounded-full ${
        active
          ? "bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]"
          : "bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.6)]"
      }`}
    />
    <span className="font-heading text-xs font-semibold uppercase tracking-wider">{label}</span>
  </button>
);

export default ControlPage;
