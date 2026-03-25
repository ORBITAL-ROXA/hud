import { NavLink } from "react-router-dom";
import { IconType } from "react-icons";
import {
  MdOutlinePerson,
  MdGroups,
  MdDashboard,
  MdAddCircle,
  MdPlayArrow,
  MdRefresh,
  MdImage,
  MdTune
} from "react-icons/md";
import { useDrawer } from "../../hooks";
import { socket } from "../../api/socket";

interface RouteProps {
  Icon: IconType;
  title: string;
  to: string;
  target?: string;
}

const routes: RouteProps[] = [
  /* Matches redirect to home (/) */
  { Icon: MdAddCircle, title: "Partidas", to: "" },
  { Icon: MdOutlinePerson, title: "Jogadores", to: "players" },
  { Icon: MdGroups, title: "Times", to: "teams" },
  { Icon: MdImage, title: "Sponsor", to: "sponsor" },
  { Icon: MdTune, title: "Controle HUD", to: "control" },
  { Icon: MdDashboard, title: "Dashboard", to: "dashboard" },
];

const refreshHud = () => {
  console.log("Refreshing hud");
  socket.emit("refreshHUD");
};

export const RouteSelect = () => {
  const { isOpen } = useDrawer();
  return (
    <div className="relative size-full overflow-y-auto">
      <div className="relative flex flex-col items-center justify-between gap-4 py-5">
        {routes.map((route, index) => (
          <NavRoutes key={index} {...route} />
        ))}
        <div className="flex size-full w-full border-t border-border pt-4 text-text">
          <button
            className="relative flex h-7 w-full items-center gap-1 rounded bg-primary py-5 font-heading text-xs font-semibold uppercase tracking-wider shadow-glow-purple transition-colors hover:bg-primary-dark"
            onClick={() => window.electron.startOverlay()}
          >
            <MdPlayArrow className="absolute left-3.5 size-7" />
            {isOpen && <p className="pl-14">Overlay</p>}
          </button>
        </div>
        <div className="flex size-full w-full text-text">
          <button
            className="relative flex h-7 w-full items-center gap-1 rounded border border-primary bg-transparent py-5 font-heading text-xs font-semibold uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-button-text"
            onClick={refreshHud}
          >
            <MdRefresh className="absolute left-3.5 size-7" />
            {isOpen && <p className="pl-14">Atualizar</p>}
          </button>
        </div>
      </div>
    </div>
  );
};

const NavRoutes = ({ Icon, title, target, to }: RouteProps) => {
  const { isOpen } = useDrawer();
  return (
    <NavLink
      to={to}
      target={target}
      className={({ isActive }) =>
        `flex w-full items-center gap-4 rounded py-2 pl-3.5 transition-colors ${isActive ? "border-l-2 border-primary bg-background-light text-text shadow-glow-purple" : "border-l-2 border-transparent text-text-secondary shadow-none hover:bg-background-light"}`
      }
    >
      {({ isActive }) => (
        <div className="flex h-7 items-center">
          <Icon
            className={`size-7 ${isActive ? "text-primary-light" : "text-text-disabled"} absolute`}
          />
          {isOpen && (
            <p
              className={`font-body text-sm font-medium ${isActive ? "" : "text-text-disabled"} pl-10`}
            >
              {title}
            </p>
          )}
        </div>
      )}
    </NavLink>
  );
};
