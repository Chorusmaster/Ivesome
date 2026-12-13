import type { Request, Response, NextFunction } from "express";
import { authenticateUser } from "../features/auth/auth.service.js";

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const accessToken = req.cookies.accessToken;

    if (!accessToken) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    req.user = await authenticateUser(accessToken);

    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}