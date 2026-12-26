import { announcementService } from "@/src/service";
import type { AnnouncementFilters } from "@/src/types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "./keys";

export const useAnnouncements = (filters?: AnnouncementFilters) => {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.announcements.all });
  const list = useQuery({
    queryKey: qk.announcements.list(filters),
    queryFn: () => announcementService.list(filters),
    placeholderData: keepPreviousData,
  });
  const create = useMutation({ mutationFn: announcementService.create, onSuccess: refresh });
  const update = useMutation({ mutationFn: announcementService.update, onSuccess: refresh });
  const remove = useMutation({ mutationFn: announcementService.remove, onSuccess: refresh });
  return { list, create, update, remove };
};
