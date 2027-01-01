import { useEffect, useState } from "react";
import Layout, { type Page } from "./components/Layout";
import SignIn from "./features/auth/SignIn";
import Dashboard from "./features/dashboard/Dashboard";
import RoomsPage from "./features/rooms/RoomsPage";
import { api, ApiError, type User } from "./lib/api";

const currentPage = (): Page => (location.hash === "#dashboard" ? "dashboard" : "rooms");

export default function App() {
  // undefined = still checking, null = signed out
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [page, setPage] = useState<Page>(currentPage);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const change = () => setPage(currentPage());
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);

  useEffect(() => {
    api<User>("/auth/me")
      .then(setUser)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) setUser(null);
        else setError("Cannot reach the server. Is it running?");
      });
  }, []);

  if (error) return <p className="p-8 text-muted">{error}</p>;
  if (user === undefined) return <p className="p-8 text-muted">Loading...</p>;
  if (user === null) return <SignIn />;

  return (
    <Layout
      user={user}
      page={page}
      onSearch={(number) => {
        setSearch(number);
        location.hash = "rooms";
      }}
      onSignOut={() => api("/auth/logout", "POST").then(() => setUser(null))}
    >
      {page === "dashboard" ? <Dashboard user={user} /> : <RoomsPage user={user} search={search} />}
    </Layout>
  );
}
