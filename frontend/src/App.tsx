import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, Route, Routes } from "react-router-dom";

import { api } from "@/api/client";
import { clearSessionToken, getSessionToken, subscribeSession } from "@/lib/api";
import Board from "@/screens/Board";
import PostIdea from "@/screens/PostIdea";
import SignUp from "@/screens/SignUp";
import LogIn from "@/screens/LogIn";
import HowItWorks from "@/screens/HowItWorks";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "block rounded-[var(--brand-radius)] px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-[var(--brand-hover)] text-[var(--brand-fg)]" : "text-[var(--brand-fg-muted)]",
  ].join(" ");

// How often the app asks the API whether the session is still alive.
const SESSION_CHECK_MS = 30_000;

interface Session {
  email: string | null;
  checking: boolean;
  expired: boolean;
}

// Follows the session: GET /auth/me tells who is logged in, and a 401 on a stored
// token means the session reached its maximum lifetime. The token is then dropped, so
// the user counts as logged out until they log in again.
function useSession(): Session {
  const [email, setEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(() => getSessionToken() !== null);
  const [expired, setExpired] = useState(false);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    if (getSessionToken() === null) {
      setEmail(null);
      setChecking(false);
      return;
    }
    let result;
    try {
      result = await api.GET("/auth/me");
    } catch {
      // The API is unreachable: keep what we know and ask again later.
      if (alive.current) setChecking(false);
      return;
    }
    if (!alive.current) return;
    if (result.data) {
      setEmail(result.data.email);
      setExpired(false);
    } else if (result.response?.status === 401) {
      setEmail(null);
      setExpired(true);
      clearSessionToken();
    }
    setChecking(false);
  }, []);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const unsubscribe = subscribeSession(() => void refresh());
    const timer = setInterval(() => void refresh(), SESSION_CHECK_MS);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      alive.current = false;
      unsubscribe();
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  return { email, checking, expired };
}

// Posting needs a logged-in user. Without one, the user goes to Log in.
function RequireSession({ session, children }: { session: Session; children: ReactNode }) {
  if (session.checking) return null;
  if (session.email === null) return <Navigate to="/log-in" replace />;
  return <>{children}</>;
}

// The screens behind sign-in render inside the side menu. Login and the other
// screens shown before sign-in render on their own, with no menu around them.
function Shell({ session }: { session: Session }) {
  return (
    <div className="flex min-h-screen">
      <aside
        className="w-56 shrink-0 border-r p-4"
        style={{
          backgroundColor: "var(--brand-surface)",
          borderColor: "var(--brand-border)",
        }}
      >
        <p
          className="mb-4 px-3 text-sm font-semibold"
          style={{ fontFamily: "var(--brand-font-heading)" }}
        >
          {"Voting idea V1"}
        </p>
        {session.email ? (
          <p className="mb-4 px-3 text-xs break-all">{"Logged in as " + session.email}</p>
        ) : (
          <p className="mb-4 px-3 text-xs">
            <Link to="/log-in" className="underline">
              {"Log in"}
            </Link>
          </p>
        )}
        <nav className="flex flex-col gap-1">
          <NavLink to="/board" className={navLinkClass}>
            {"Idea board"}
          </NavLink>
          <NavLink to="/post-idea" className={navLinkClass}>
            {"Post an idea"}
          </NavLink>
          <NavLink to="/how-it-works" className={navLinkClass}>
            {"How it works"}
          </NavLink>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        {session.expired && session.email === null && (
          <div role="alert" className="border-b p-3 text-sm">
            {"Your session has ended. "}
            <Link to="/log-in" className="underline">
              {"Log in again"}
            </Link>
            {" before posting or voting."}
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  const session = useSession();
  return (
    <Routes>
      <Route path="/sign-up" element={<SignUp />} />
      <Route path="/log-in" element={<LogIn />} />
      <Route element={<Shell session={session} />}>
        <Route path="/board" element={<Board />} />
        <Route
          path="/post-idea"
          element={
            <RequireSession session={session}>
              <PostIdea />
            </RequireSession>
          }
        />
        <Route path="/how-it-works" element={<HowItWorks />} />
      </Route>
      <Route path="*" element={<Navigate to="/log-in" replace />} />
    </Routes>
  );
}
