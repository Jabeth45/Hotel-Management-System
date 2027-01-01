import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import SignIn from "./features/auth/SignIn";
import BookingsPage from "./features/bookings/BookingsPage";
import GuestsPage from "./features/guests/GuestsPage";
import OverviewPage from "./features/overview/OverviewPage";
import RoomsPage from "./features/rooms/RoomsPage";
import StaffPage from "./features/staff/StaffPage";
import { api, ApiError, type User } from "./lib/api";

export default function App() {
  const qc = useQueryClient();

  const {
    data: user,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      try {
        return await api<User>("/auth/me");
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    retry: false,
  });

  const signOutMutation = useMutation({
    mutationFn: () => api("/auth/logout", "POST"),
    onSuccess: () => {
      qc.setQueryData(["me"], null);
      qc.clear();
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        Loading StayOps...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6 text-sm text-danger">
        Cannot reach the server. Make sure the backend API is running on port 4000.
      </div>
    );
  }

  if (!user) {
    return <SignIn />;
  }

  return (
    <Layout user={user} onSignOut={() => signOutMutation.mutate()}>
      <Routes>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/rooms" element={<RoomsPage user={user} />} />
        <Route path="/guests" element={<GuestsPage />} />
        {user.role === "ADMIN" && <Route path="/staff" element={<StaffPage user={user} />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
