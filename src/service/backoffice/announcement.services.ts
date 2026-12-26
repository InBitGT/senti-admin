import { get, post, put, remove } from "@/apis";
import { ENDPOINT } from "@/lib";
import { Announcement, AnnouncementFilters, AnnouncementInput, Paginated } from "@/src/types";
import { unwrap } from "./helpers";

export const announcementService = {
  list: async (filters?: AnnouncementFilters) =>
    unwrap(await get<Paginated<Announcement>>(ENDPOINT.announcement.list({ ...filters }))),
  get: async (id: number) => unwrap(await get<Announcement>(ENDPOINT.announcement.byId(id))),
  create: async (data: AnnouncementInput) =>
    unwrap(await post<Announcement, AnnouncementInput>(ENDPOINT.announcement.list(), data), ["201"]),
  update: async ({ id, data }: { id: number; data: AnnouncementInput }) =>
    unwrap(await put<Announcement, AnnouncementInput>(ENDPOINT.announcement.byId(id), data)),
  remove: async (id: number) => unwrap(await remove<null>(ENDPOINT.announcement.byId(id))),
};
