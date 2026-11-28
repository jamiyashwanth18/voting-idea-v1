import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";

import App from "./App";

vi.mock("@/api/client", () => ({ api: { GET: vi.fn(), POST: vi.fn() } }));

const get = vi.mocked(api.GET) as unknown as ReturnType<typeof vi.fn>;

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe("session", () => {
  beforeEach(() => {
    get.mockReset();
    window.localStorage.clear();
  });

  it("[AC-005] shows the logged-in user while the session is alive", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    get.mockResolvedValue({
      data: { id: "1", email: "maya@example.com", role: "user" },
      response: { status: 200 },
    });
    renderAt("/board");
    expect(await screen.findByText("Logged in as maya@example.com")).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith("/auth/me");
  });

  it("[AC-007] treats an expired session as logged out and says to log in again", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    get.mockResolvedValue({
      error: { code: "NOT_AUTHENTICATED", message: "ended" },
      response: { status: 401 },
    });
    renderAt("/board");
    expect(await screen.findByText(/Your session has ended/)).toBeInTheDocument();
    expect(screen.queryByText(/Logged in as/)).toBeNull();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });

  it("[AC-007] sends an expired session to Log in before posting", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    get.mockResolvedValue({
      error: { code: "NOT_AUTHENTICATED", message: "ended" },
      response: { status: 401 },
    });
    renderAt("/post-idea");
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Log in."),
    );
  });

  it("[AC-007] sends a visitor with no session to Log in before posting", async () => {
    renderAt("/post-idea");
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Log in."),
    );
    expect(get).not.toHaveBeenCalled();
  });
});
