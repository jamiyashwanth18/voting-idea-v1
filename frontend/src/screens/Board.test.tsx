import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";

import Board from "./Board";

vi.mock("@/api/client", () => ({ api: { POST: vi.fn(), GET: vi.fn() } }));

const post = vi.mocked(api.POST) as unknown as ReturnType<typeof vi.fn>;

function renderScreen() {
  return render(
    <MemoryRouter>
      <Board />
    </MemoryRouter>,
  );
}

describe("Board log out", () => {
  beforeEach(() => {
    post.mockReset();
    window.localStorage.clear();
  });

  it("[AC-008] logs out: calls the API, drops the token and shows the logged-out state", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    post.mockResolvedValue({ response: { status: 204 } });
    renderScreen();
    expect(screen.getByText("Logged in")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByText(/You are logged out/)).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith("/auth/logout");
    expect(window.localStorage.getItem("session_token")).toBeNull();
    expect(screen.getByText("Browsing as a visitor")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Log out" })).toBeNull();
  });

  it("[AC-008] ends the session on this device even when the API is unreachable", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    post.mockRejectedValue(new Error("offline"));
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByText(/You are logged out/)).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });

  it("[AC-009] asks to log in when voting after logout", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    post.mockResolvedValue({ response: { status: 204 } });
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    await screen.findByText(/You are logged out/);
    fireEvent.click(screen.getAllByRole("button", { name: /^Upvote / })[0]);
    expect(await screen.findByRole("group", { name: "Log in to vote" })).toBeInTheDocument();
  });

  it("[AC-009] asks to log in when the session ended elsewhere before a vote", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    renderScreen();
    window.localStorage.removeItem("session_token");
    fireEvent.click(screen.getAllByRole("button", { name: /^Upvote / })[0]);
    await waitFor(() =>
      expect(screen.getByRole("group", { name: "Log in to vote" })).toBeInTheDocument(),
    );
  });
});
