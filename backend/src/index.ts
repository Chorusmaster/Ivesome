import { createServer } from "node:http";
import { Server } from "socket.io";

import { env } from "./config/env.js";
import app from "./app.js";
import { initializeWebSocket } from "./websocket/index.js";

const port = env.port;

const httpServer = createServer(app);

export const io = new Server(httpServer, {
  cors: {
    origin: env.frontendUrl,
    credentials: true,
  },
});

initializeWebSocket(io);

httpServer.listen(port, () => {
  console.log(`Backend running on port ${port}`);
});