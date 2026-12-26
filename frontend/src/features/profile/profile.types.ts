export type ProfileStats = {
  ideas: number;
  projects: number;
  upvotes: number;
};

export type ProfileLocation = {
  latitude: number;
  longitude: number;
  countryCode?: string | null;
};

export type Profile = {
  location?: ProfileLocation | null;
  bio?: string;
  about?: string;
  skills: string[];
  interests: string[];
  links: ProfileLinkInput[];
  stats: ProfileStats;
};

export interface UpdateProfileData {
  firstName: string;
  lastName: string;
  login: string;
  location?: ProfileLocation | null;
  bio?: string;
  about?: string;
  skills: string[];
  interests: string[];
  links: ProfileLinkInput[];
  avatar?: File;
}

export type ProfileLinkInput = {
  id: string;
  link: string;
};

export interface ProfileLink {
  type: "GITHUB" | "LINKEDIN" | "UNKNOWN"
  link: string
}

export type UserSearchResult = {
  id: string;
  login: string;
  role: "USER" | "ADMIN";
  firstName: string | null;
  lastName: string | null;
  avatarLink: string | null;
  bio: string | null;
  location: { countryCode: string | null } | null;
  skills: string[];
  createdAt: string;
};

export type BlockedUser = {
  id: string;
  login: string;
  firstName: string | null;
  lastName: string | null;
};