import type {
  BlockedUser,
  UpdateProfileData,
  UserSearchResult,
} from "./profile.types";
import { api } from "@/api/axios";
import qs from "qs";

export const updateProfile = async (data: UpdateProfileData) => {
  const formData = new FormData();

  if (data.firstName) {
    formData.append("firstName", data.firstName);
  }

  if (data.lastName) {
    formData.append("lastName", data.lastName);
  }

  if (data.login) {
    formData.append("login", data.login);
  }

  if (data.location !== undefined) {
    formData.append("location", JSON.stringify(data.location));
  }

  if (data.bio) {
    formData.append("bio", data.bio);
  }

  if (data.about) {
    formData.append("about", data.about);
  }

  formData.append("skills", JSON.stringify(data.skills));
  formData.append("interests", JSON.stringify(data.interests));
  formData.append("links", JSON.stringify(data.links));

  if (data.avatar) {
    formData.append("avatar", data.avatar);
  }

  const { data: user } = await api.put("/profile", formData);

  return user;
};

export const getProfile = async () => {
  const { data } = await api.get("/users");
  return data;
}

export const getUser = async (id: string) => {
  const { data } = await api.get(`/user/${id}`);
  return data;
};

export const searchUsers = async (
  query?: string,
  sort?: "relevant" | "newest" | "popular" | "nearest",
  skills?: string[],
) => {
  const { data } = await api.get<UserSearchResult[]>("/users", {
    params: {
      ...(query && { query }),
      ...(sort && { sort }),
      ...((skills && skills.length > 0) && { skills }),
    },
    paramsSerializer: (params) =>
      qs.stringify(params, { arrayFormat: "repeat" }),
  });
  return data;
};

export const updateUserStatus = async (
  userId: string,
  status: "ACTIVE" | "BLOCKED",
) => {
  const { data } = await api.patch(`/users/${userId}/status`, { status });
  return data;
};

export const getBlockedUsers = async () => {
  const { data } = await api.get<BlockedUser[]>("/users/blocked");
  return data;
};