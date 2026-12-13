import type { Server } from "socket.io";
import type { Notification } from "../generated/prisma/client.js";

let io: Server;

export function initializeRealtimeGateway(server: Server) {
  io = server;
}

export function notifyUser(userId: string, notification: Notification) {
  io.to(`user:${userId}`).emit("notification:new", notification);
}

export function notifyConversationMembers(
  memberIds: string[],
  event:
    | "conversation:message:new"
    | "conversation:message:updated"
    | "conversation:message:deleted",
  message: unknown,
) {
  io.to(memberIds.map((userId) => `user:${userId}`)).emit(event, message);
}

export function notifyWorkspaceMembers(
  memberIds: string[],
  event: "task:created" | "task:updated" | "task:deleted",
  task: unknown,
) {
  io.to(memberIds.map((userId) => `user:${userId}`)).emit(event, task);
}
