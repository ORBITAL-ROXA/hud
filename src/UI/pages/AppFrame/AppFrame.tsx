import { useState, useEffect } from "react";
import { MdClose } from "react-icons/md";
import { VscChromeMinimize, VscChromeMaximize } from "react-icons/vsc";
import { socket } from "../../api/socket";

export const AppFrame = () => {
  const [maximized, setMaximized] = useState<boolean>(false);
  const [gsiConnected, setGsiConnected] = useState<boolean>(false);

  useEffect(() => {
    const handleGsiStatus = (data: { connected: boolean }) => {
      setGsiConnected(data.connected);
    };
    socket.on("gsiStatus", handleGsiStatus);
    return () => {
      socket.off("gsiStatus", handleGsiStatus);
    };
  }, []);

  const handle_maximize = () => {
    if (maximized || screen.availWidth - window.innerWidth === 0) {
      window.electron.sendFrameAction("RESET");
    } else {
      window.electron.sendFrameAction("MAXIMIZE");
    }
    setMaximized(!maximized);
  };
  return (
    <div
      id="AppFrame"
      className="relative flex h-7 w-full items-center bg-background-contrast pl-4 text-text"
    >
      {/* GSI Status LED */}
      <div className="noDrag flex items-center gap-2" title={gsiConnected ? "CS2 conectado" : "CS2 desconectado"}>
        <div
          className={`size-2.5 rounded-full ${
            gsiConnected
              ? "bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]"
              : "bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.6)]"
          }`}
        />
        <span className="text-xs text-text-secondary">
          {gsiConnected ? "GSI" : "GSI"}
        </span>
      </div>

      <div className="absolute left-1/2 flex -translate-x-1/2 font-heading text-sm font-bold tracking-widest uppercase">
        <p>Orbital</p>
        <p className="ml-1 text-primary-light">Roxa</p>
      </div>
      <div className="absolute right-0 inline-flex h-full w-min justify-end">
        <button
          id="minimize"
          onClick={() => window.electron.sendFrameAction("MINIMIZE")}
          className="noDrag flex w-12 items-center justify-center transition-colors hover:bg-border hover:text-primary"
        >
          <VscChromeMinimize className="size-5" />
        </button>
        <button
          id="maximize"
          onClick={handle_maximize}
          className="noDrag flex w-12 items-center justify-center transition-colors hover:bg-border hover:text-primary"
        >
          <VscChromeMaximize className="size-5" />
        </button>
        <button
          id="quit"
          onClick={() => window.electron.sendFrameAction("CLOSE")}
          className="noDrag flex w-12 items-center justify-center transition-colors hover:bg-border hover:bg-red-400"
        >
          <MdClose className="size-5" />
        </button>
      </div>
    </div>
  );
};
