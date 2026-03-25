import { Server } from "socket.io";
import http from "http";
import { getLastGsiTimestamp } from "../gsi/gsi.js";

export let io: Server;

/**
 * Initialize a socketio websocket server.
 */
export function initializeWebSocket(server: http.Server) {
  io = new Server(server, {
    cors: {
      origin: "*",
    },
  });

  // IO sends to all clients including sender
  // socket.broadcast.emit sends to all clients except sender
  // socket.emit sends to the sender only

  io.on("connection", (socket) => {
    socket.emit("update", { data: "Initial data from server" });

    socket.on("match", () => {
      console.log("test");
    });

    socket.on("refreshHUD", () => {
      // Broadcast to all connected clients including sender
      io.emit("refreshHUD");
    });
  });

  // Emit GSI connection status every 2 seconds
  setInterval(() => {
    const lastTimestamp = getLastGsiTimestamp();
    const connected = lastTimestamp > 0 && (Date.now() - lastTimestamp) < 5000;
    io.emit("gsiStatus", { connected, lastTimestamp });
  }, 2000);

  return io;
}
