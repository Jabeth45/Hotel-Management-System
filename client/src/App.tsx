import { useEffect, useState } from "react";
import Layout from "./components/Layout";
import SignIn from "./features/auth/SignIn";
import Dashboard from "./features/dashboard/Dashboard";
import { api, ApiError, type User } from "./lib/api";

export default function App() {
  // undefined = still checking, null = signed out
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [error, setError] = useState("");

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
    <Layout user={user} onSignOut={() => api("/auth/logout", "POST").then(() => setUser(null))}>
      <Dashboard user={user} />
    </Layout>
  );
}
