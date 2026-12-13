import type { Server } from "socket.io";
import { authenticateSocket } from "../middlewares/websocket-auth.middleware.js";
import { initializeRealtimeGateway } from "./realtime-gateway.js";

export function initializeWebSocket(io: Server) {
  io.use(authenticateSocket);
  initializeRealtimeGateway(io);

  io.on("connection", (socket) => {
    const userId = socket.data.user.id;
    socket.join(`user:${userId}`);

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.id}`);
    });
  });
}
