import { useQueryClient } from "@tanstack/react-query";
import { Navigate, Route, Routes, useSearchParams } from "react-router";
import Layout from "./components/Layout";
import { EmptyState, ErrorState, Loading } from "./components/ui/States";
import BookingsPage from "./features/bookings/BookingsPage";
import GuestsPage from "./features/guests/GuestsPage";
import SignIn from "./features/auth/SignIn";
import Overview from "./features/overview/Overview";
import RoomsPage from "./features/rooms/RoomsPage";
import { api, type User } from "./lib/api";
import { useMe } from "./lib/queries";

function Rooms({ user }: { user: User }) {
  const [params] = useSearchParams();
  return <RoomsPage user={user} search={params.get("room") ?? ""} />;
}

function NotBuilt({ title }: { title: string }) {
  return (
    <>
      <h1 className="text-xl font-semibold">{title}</h1>
      <EmptyState text="This page is not built yet." />
    </>
  );
}

export default function App() {
  const me = useMe();
  const queryClient = useQueryClient();

  if (me.isPending) return <div className="p-8"><Loading /></div>;
  if (me.data === null) return <SignIn />;
  if (!me.data) {
    return (
      <div className="p-8">
        <ErrorState message="Cannot reach the server. Is it running?" onRetry={() => me.refetch()} />
      </div>
    );
  }

  const user = me.data;
  const signOut = async () => {
    await api("/auth/logout", "POST");
    queryClient.setQueryData(["me"], null);
    queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
  };

  return (
    <Layout user={user} onSignOut={signOut}>
      <Routes>
        <Route path="/" element={<Overview user={user} />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/rooms" element={<Rooms user={user} />} />
        <Route path="/guests" element={<GuestsPage />} />
        {user.role === "ADMIN" && <Route path="/staff" element={<NotBuilt title="Staff" />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
