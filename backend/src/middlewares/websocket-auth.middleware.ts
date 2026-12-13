import type { Socket } from "socket.io";
import { parseCookie } from "cookie";
import { authenticateUser } from "../features/auth/auth.service.js";

export async function authenticateSocket(
  socket: Socket,
  next: (err?: Error) => void
) {
  try {
    const cookies = parseCookie(socket.request.headers.cookie ?? "");
    const accessToken = cookies.accessToken;

    if (!accessToken) {
      return next(new Error("Unauthorized"));
    }

    const user = await authenticateUser(accessToken);

    socket.data.user = user;

    next();
  } catch {
    next(new Error("Unauthorized"));
  }
}