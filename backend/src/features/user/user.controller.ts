import type { Request, Response } from "express";
import {
  updateProfile,
  getUserProfile,
  deleteUser,
  searchUsers,
  updateUserStatus,
} from "./user.service.js";
import { getParam } from "../../utils/validation.js";
import { ApiError } from "../../types/error.types.js";
import {
  USER_ROLE_VALUES,
  USER_SEARCH_SORT_VALUES,
  type UserRole,
  type UserSearchSort,
} from "./user.types.js";

function isUserSearchSort(value: unknown): value is UserSearchSort {
  return USER_SEARCH_SORT_VALUES.some((sort) => sort === value);
}

function isUserRole(value: unknown): value is UserRole {
  return USER_ROLE_VALUES.some((role) => role === value);
}

export async function updateProfileHandler(req: Request, res: Response) {
  const imageUrl = req.file
    ? `/uploads/images/${req.file.filename}`
    : undefined;

  const result = await updateProfile(req.user.id, req.body, imageUrl);

  res.json(result);
}

export async function getUserHandler(req: Request, res: Response) {
  res.json(
    await getUserProfile(getParam(req.params.id, "user id"), req.user?.id),
  );
}

export async function searchUsersHandler(req: Request, res: Response) {
  const query = req.query.query;
  if (query !== undefined && typeof query !== "string") {
    throw new ApiError(422, "Invalid user search query");
  }

  const sort = req.query.sort;
  if (sort !== undefined && !isUserSearchSort(sort)) {
    throw new ApiError(422, "Invalid user search sort");
  }

  const roleValues: unknown[] = (
    Array.isArray(req.query.roles)
      ? req.query.roles
      : req.query.roles
        ? [req.query.roles]
        : []
  );
  const roles = roleValues.map((role) => {
    if (!isUserRole(role)) {
      throw new ApiError(422, "Invalid user search role");
    }
    return role;
  });

  const skills = (
    Array.isArray(req.query.skills)
      ? req.query.skills
      : req.query.skills
        ? [req.query.skills]
        : []
  ).filter((skill): skill is string => typeof skill === "string");

  res.json(
    await searchUsers(
      query?.trim() || undefined,
      sort,
      req.user?.id,
      skills,
      roles,
    ),
  );
}

export async function deleteMeHandler(req: Request, res: Response) {
  await deleteUser(req.user.id);
  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");
  res.status(204).send();
}

export async function updateUserStatusHandler(req: Request, res: Response) {
  const userId = getParam(req.params.userId, "user id");
  const status = req.body.status;

  if (status !== "ACTIVE" && status !== "BLOCKED") {
    throw new ApiError(422, "Invalid user status to change to");
  }

  res.json(await updateUserStatus(userId, status));
}
