import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";

import Board from "./Board";

vi.mock("@/api/client", () => ({ api: { POST: vi.fn(), GET: vi.fn() } }));

const post = vi.mocked(api.POST) as unknown as ReturnType<typeof vi.fn>;
const get = vi.mocked(api.GET) as unknown as ReturnType<typeof vi.fn>;

function idea(n: number, voteCount = 10 - n) {
  return {
    id: "idea-" + n,
    title: "Idea title " + n,
    description: "Idea description " + n,
    voteCount,
    createdAt: "2026-11-01T10:00:00Z",
  };
}

function renderScreen() {
  return render(
    <MemoryRouter>
      <Board />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  post.mockReset();
  get.mockReset();
  get.mockResolvedValue({ data: { items: [idea(1), idea(2)], nextCursor: null } });
  window.localStorage.clear();
});

describe("Board public list", () => {
  it("[AC-010] shows title, short description and vote count without logging in", async () => {
    renderScreen();
    expect(await screen.findByText("Idea title 1")).toBeInTheDocument();
    expect(screen.getByText("Idea description 1")).toBeInTheDocument();
    expect(screen.getByLabelText("9 votes")).toBeInTheDocument();
    expect(screen.getByText("Idea title 2")).toBeInTheDocument();
    expect(screen.getByText("Browsing as a visitor")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Log in to vote" })).toBeNull();
    expect(get).toHaveBeenCalledWith("/ideas", expect.anything());
  });

  it("[AC-010] shows a loading state while the ideas load", () => {
    get.mockReturnValue(new Promise(() => {}));
    renderScreen();
    expect(screen.getByLabelText("Loading ideas")).toBeInTheDocument();
  });

  it("[NFR-010] loads the next page from the cursor and keeps the ranking order", async () => {
    get.mockResolvedValueOnce({ data: { items: [idea(1), idea(2)], nextCursor: "cursor-2" } });
    get.mockResolvedValueOnce({ data: { items: [idea(3), idea(4)], nextCursor: null } });
    renderScreen();
    await screen.findByText("Idea title 1");
    fireEvent.click(screen.getByRole("button", { name: "Load more ideas" }));
    expect(await screen.findByText("Idea title 4")).toBeInTheDocument();
    expect(get).toHaveBeenLastCalledWith("/ideas", {
      params: { query: expect.objectContaining({ cursor: "cursor-2" }) },
    });
    const titles = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual(["Idea title 1", "Idea title 2", "Idea title 3", "Idea title 4"]);
    expect(screen.queryByRole("button", { name: "Load more ideas" })).toBeNull();
  });

  it("[NFR-010] shows no load more button on the last page", async () => {
    renderScreen();
    await screen.findByText("Idea title 1");
    expect(screen.queryByRole("button", { name: "Load more ideas" })).toBeNull();
  });

  it("[AC-011] invites users to post the first idea when there are none", async () => {
    get.mockResolvedValue({ data: { items: [], nextCursor: null } });
    renderScreen();
    expect(await screen.findByText("No ideas yet. Yours could be the first.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Post the first idea/ })).toBeInTheDocument();
  });

  it("[AC-010] shows an error with a retry when the ideas cannot be loaded", async () => {
    get.mockRejectedValueOnce(new Error("offline"));
    renderScreen();
    expect(await screen.findByText("The board didn’t load")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Idea title 1")).toBeInTheDocument();
  });
});

describe("Board log out", () => {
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
    fireEvent.click((await screen.findAllByRole("button", { name: /^Upvote / }))[0]);
    expect(await screen.findByRole("group", { name: "Log in to vote" })).toBeInTheDocument();
  });

  it("[AC-009] asks to log in when the session ended elsewhere before a vote", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    renderScreen();
    const buttons = await screen.findAllByRole("button", { name: /^Upvote / });
    window.localStorage.removeItem("session_token");
    fireEvent.click(buttons[0]);
    await waitFor(() =>
      expect(screen.getByRole("group", { name: "Log in to vote" })).toBeInTheDocument(),
    );
  });
});
