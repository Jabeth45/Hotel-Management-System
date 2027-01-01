import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, type Booking, type Room, type Summary, type User } from "./api";

export type BookingRow = Booking & { createdAt: string; room: Room };

// null means signed out
export const useMe = () =>
  useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await api<User>("/auth/me");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
  });

export const useDashboard = () => useQuery({ queryKey: ["dashboard"], queryFn: () => api<Summary>("/dashboard") });
export const useRooms = () => useQuery({ queryKey: ["rooms"], queryFn: () => api<Room[]>("/rooms") });
export const useBookings = () => useQuery({ queryKey: ["bookings"], queryFn: () => api<BookingRow[]>("/bookings") });

// For POST actions such as check-in: reload everything afterwards
export function useAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (path: string) => api(path, "POST"),
    onSettled: () => queryClient.invalidateQueries(),
  });
}
