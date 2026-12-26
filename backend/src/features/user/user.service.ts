import type {
  RawUpdateUserData,
  UserSearchSort,
  UserStatus,
} from "./user.types.js";
import {
  deleteUserById,
  getBlockedUsers as getBlockedUsersDb,
  getUserById,
  searchPublicUsers,
  updateUser,
} from "./user.repository.js";
import { ApiError } from "../../types/error.types.js";
import { getSettingsByUserId } from "../settings/settings.repository.js";
import { enrichLocation } from "../nominatim/nominatim.service.js";

export async function getUser(userId: string) {
  const user = await getUserById(userId);

  if (!user) return null;

  const {
    id,
    login,
    email,
    firstName,
    lastName,
    avatarLink,
    location,
    bio,
    role,
    status,
    about,
    skills,
    interests,
    links,
    createdAt,
  } = user;

  return {
    id,
    login,
    email,
    firstName,
    lastName,
    avatarLink,
    location,
    bio,
    role,
    status,
    about,
    skills: skills.map(({ name }) => name),
    interests: interests.map(({ name }) => name),
    links,
    createdAt,
  };
}

export async function getUserProfile(
  userId: string,
  requesterId?: string,
  requesterRole?: "USER" | "ADMIN",
) {
  const user = await getUserById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isOwner = requesterId === userId;
  const settings = await getSettingsByUserId(userId);

  if (!isOwner && !settings.publicProfile) {
    throw new ApiError(404, "User not found");
  }

  const {
    id,
    login,
    email,
    firstName,
    lastName,
    avatarLink,
    location,
    bio,
    about,
    links,
    createdAt,
    role,
    status
  } = user;

  return {
    id,
    login,
    ...(isOwner || settings.showEmail ? { email } : {}),
    firstName,
    lastName,
    avatarLink,
    ...(isOwner
      ? { location }
      : settings.showLocation
        ? { location: { countryCode: location?.countryCode } }
        : {}),
    bio,
    about,
    role,
    ...(isOwner || requesterRole === "ADMIN" ? { status } : {}),
    skills: user.skills.map(({ name }) => name),
    interests: user.interests.map(({ name }) => name),
    links,
    createdAt,
  };
}

export async function searchUsers(
  query?: string,
  sort?: UserSearchSort,
  requesterId?: string,
  skills?: string[],
) {
  return searchPublicUsers(query, sort, requesterId, skills);
}

export async function listBlockedUsers() {
  return getBlockedUsersDb();
}

export async function deleteUser(userId: string) {
  return await deleteUserById(userId);
}

export async function updateProfile(
  userId: string,
  data: RawUpdateUserData,
  avatarLink?: string,
) {
  const location =
    data.location == null ? data.location : await enrichLocation(data.location);
  const skills = data.skills
    ? ([...new Set((JSON.parse(data.skills) as string[]).map((name) => name.trim()))] as string[])
    : undefined;

  const interests = data.interests
    ? ([...new Set((JSON.parse(data.interests) as string[]).map((name) => name.trim()))] as string[])
    : undefined;

  const user = await updateUser(userId, {
    login: data.login,
    firstName: data.firstName,
    lastName: data.lastName,
    location,
    bio: data.bio,
    about: data.about,
    skills,
    interests,
    links: data.links ? JSON.parse(data.links) : undefined,
    avatarLink,
  });

  return {
    ...user,
    skills: user.skills.map(({ name }) => name),
    interests: user.interests.map(({ name }) => name),
  };
}

export async function updateUserStatus(userId: string, status: UserStatus) {
  const user = await getUserById(userId);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const updatedUser = await updateUser(userId, { status });
  return {
    ...updatedUser,
    skills: updatedUser.skills.map(({ name }) => name),
    interests: updatedUser.interests.map(({ name }) => name),
  };
}
