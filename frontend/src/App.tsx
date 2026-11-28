import { NavLink, Navigate, Outlet, Route, Routes } from "react-router-dom";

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

// The screens behind sign-in render inside the side menu. Login and the other
// screens shown before sign-in render on their own, with no menu around them.
function Shell() {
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
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/sign-up" element={<SignUp />} />
      <Route path="/log-in" element={<LogIn />} />
      <Route element={<Shell />}>
        <Route path="/board" element={<Board />} />
        <Route path="/post-idea" element={<PostIdea />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
      </Route>
      <Route path="*" element={<Navigate to="/log-in" replace />} />
    </Routes>
  );
}
