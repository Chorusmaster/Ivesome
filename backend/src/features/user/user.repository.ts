import { prisma } from "../../config/database.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { Skill, Tag, User } from "../../generated/prisma/client.js";
import type { CreateUserData, UpdateUserData } from "./user.types.js";
import type { UserSearchSort, UserStatus } from "./user.types.js";

export type UserWithPreferences = User & {
  skills: Skill[];
  interests: Tag[];
};

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    include: {
      skills: { select: { id: true, name: true } },
      interests: { select: { id: true, name: true } },
      location: {
        select: {
          latitude: true,
          longitude: true,
          countryCode: true,
        },
      },
    },
  });
}

export async function getUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { email } });
}

export async function getUserByLogin(login: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { login } });
}

export async function getUserAuthStatus(
  id: string,
): Promise<Pick<User, "status"> | null> {
  return prisma.user.findUnique({
    where: { id },
    select: { status: true },
  });
}

export async function createUser(
  login: string,
  email: string,
  passwordHash: string,
): Promise<User> {
  return prisma.user.create({
    data: { login, email, passwordHash },
  });
}

export async function createUsers(users: CreateUserData[]): Promise<User[]> {
  return Promise.all(
    users.map(({ login, email, passwordHash, role, status }) =>
      prisma.user.create({
        data: { login, email, passwordHash, role, status },
      }),
    ),
  );
}

export async function getAllUsers(): Promise<User[]> {
  return prisma.user.findMany();
}

export async function getBlockedUsers() {
  return prisma.user.findMany({
    where: { status: "BLOCKED" },
    select: {
      id: true,
      login: true,
      firstName: true,
      lastName: true,
    },
    orderBy: { login: "asc" },
  });
}

function getDistance(
  first: { latitude: number; longitude: number },
  second: { latitude: number; longitude: number },
) {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(second.latitude - first.latitude);
  const longitudeDifference = toRadians(second.longitude - first.longitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(first.latitude)) *
      Math.cos(toRadians(second.latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;
  const boundedHaversine = Math.min(1, Math.max(0, haversine));

  return (
    2 * Math.atan2(Math.sqrt(boundedHaversine), Math.sqrt(1 - boundedHaversine))
  );
}

export async function searchPublicUsers(
  query?: string,
  sort: UserSearchSort = "relevant",
  requesterId?: string,
  skills: string[] = [],
) {
  const searchTerm = query?.trim();
  const skillFilters = [...new Set(skills.map((name) => name.trim()).filter(Boolean))];

  const users = await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      AND: [
        {
          OR: [
            { settings: { is: null } },
            { settings: { is: { publicProfile: true } } },
          ],
        },
        ...(skillFilters.length > 0
          ? [{ skills: { some: { name: { in: skillFilters } } } }]
          : []),
        ...(searchTerm
          ? [
              {
                OR: [
                  { login: { contains: searchTerm, mode: "insensitive" as const } },
                  { firstName: { contains: searchTerm, mode: "insensitive" as const } },
                  { lastName: { contains: searchTerm, mode: "insensitive" as const } },
                  { bio: { contains: searchTerm, mode: "insensitive" as const } },
                ],
              },
            ]
          : []),
      ],
    },
    select: {
      id: true,
      login: true,
      role: true,
      firstName: true,
      lastName: true,
      avatarLink: true,
      bio: true,
      createdAt: true,
      location: {
        select: { latitude: true, longitude: true, countryCode: true },
      },
      skills: { select: { name: true } },
      settings: { select: { showLocation: true } },
      projectMemberships: {
        where: { project: { status: "ACTIVE", visibility: "PUBLIC" } },
        select: {
          project: { select: { _count: { select: { upvotes: true } } } },
        },
      },
    },
  });

  const requester =
    sort === "nearest" && requesterId
      ? await prisma.user.findUnique({
          where: { id: requesterId },
          select: {
            location: { select: { latitude: true, longitude: true } },
          },
        })
      : null;

  const origin = requester?.location;
  const results = users.map(
    ({ location, skills, settings, projectMemberships, ...user }) => ({
      ...user,
      location:
        settings?.showLocation === false || !location
          ? null
          : { countryCode: location.countryCode },
      skills: skills.map(({ name }) => name),
      popularity: projectMemberships.reduce(
        (total, { project }) => total + project._count.upvotes,
        0,
      ),
      distance:
        sort === "nearest" &&
        origin &&
        location &&
        settings?.showLocation !== false
          ? getDistance(origin, location)
          : null,
    }),
  );

  results.sort((first, second) => {
    if (sort === "newest") {
      return second.createdAt.getTime() - first.createdAt.getTime();
    }

    if (sort === "popular" && first.popularity !== second.popularity) {
      return second.popularity - first.popularity;
    }

    if (sort === "nearest") {
      if (first.distance === null && second.distance !== null) return 1;
      if (second.distance === null && first.distance !== null) return -1;
      if (first.distance !== null && second.distance !== null) {
        const distanceDifference = first.distance - second.distance;
        if (distanceDifference !== 0) return distanceDifference;
      }
    }

    return second.createdAt.getTime() - first.createdAt.getTime();
  });

  return results
    .slice(0, 50)
    .map(({ popularity, distance, ...user }) => user);
}

export async function deleteAllUsers() {
  return prisma.user.deleteMany();
}

export async function deleteUserById(id: string): Promise<User> {
  return prisma.user.delete({ where: { id } });
}

export async function updateUserStatusWithSession(
  userId: string,
  newStatus: UserStatus,
  tx: Prisma.TransactionClient | typeof prisma = prisma,
) {
  return tx.user.update({
    where: { id: userId },
    data: { status: newStatus },
  });
}

export async function updateUser(
  userId: string,
  data: UpdateUserData,
  tx: Prisma.TransactionClient | typeof prisma = prisma,
) {
  const skills =
    data.skills === undefined
      ? undefined
      : await Promise.all(
          [...new Set(data.skills.map((name) => name.trim()))].map((name) =>
            tx.skill.upsert({
              where: { name },
              update: {},
              create: { name },
              select: { id: true },
            }),
          ),
        );

  const interests =
    data.interests === undefined
      ? undefined
      : await Promise.all(
          [...new Set(data.interests.map((name) => name.trim()))].map((name) =>
            tx.tag.upsert({
              where: { name },
              update: {},
              create: { name },
              select: { id: true },
            }),
          ),
        );

  return tx.user.update({
    where: { id: userId },
    data: {
      ...(data.login !== undefined && { login: data.login }),
      ...(data.email !== undefined && { email: data.email }),
      ...(data.passwordHash !== undefined && { passwordHash: data.passwordHash, }),
      ...(data.role !== undefined && { role: data.role }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.firstName !== undefined && { firstName: data.firstName }),
      ...(data.lastName !== undefined && { lastName: data.lastName }),
      ...(data.avatarLink !== undefined && { avatarLink: data.avatarLink, }),
      ...(data.location !== undefined && {
        location:
          data.location === null
            ? { disconnect: true }
            : {
                upsert: {
                  create: data.location,
                  update: data.location,
                },
              },
      }),
      ...(data.bio !== undefined && { bio: data.bio, }),
      ...(data.about !== undefined && { about: data.about, }),
      ...(skills !== undefined && {
        skills: { set: skills.map(({ id }) => ({ id })) },
      }),
      ...(interests !== undefined && {
        interests: { set: interests.map(({ id }) => ({ id })) },
      }),
      ...(data.links !== undefined && { 
          links: data.links as unknown as Prisma.InputJsonValue, 
        }),
    },
    include: {
      skills: { select: { id: true, name: true } },
      interests: { select: { id: true, name: true } },
      location: {
        select: {
          latitude: true,
          longitude: true,
          countryCode: true,
        },
      },
    },
  });
}