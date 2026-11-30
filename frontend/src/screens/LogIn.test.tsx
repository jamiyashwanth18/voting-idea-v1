import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";

import LogIn from "./LogIn";

vi.mock("@/api/client", () => ({ api: { POST: vi.fn() } }));

const post = vi.mocked(api.POST) as unknown as ReturnType<typeof vi.fn>;

const GENERIC = "That email and password don't match an account. Check both and try again.";

function fill(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: /Log in and return to the board/ }));
}

function renderScreen() {
  return render(
    <MemoryRouter>
      <LogIn />
    </MemoryRouter>,
  );
}

describe("LogIn", () => {
  beforeEach(() => {
    post.mockReset();
    window.localStorage.clear();
  });

  it("[AC-005] logs in with the right credentials and shows the logged-in state", async () => {
    const password = crypto.randomUUID();
    post.mockResolvedValue({
      data: {
        token: "t",
        user: { id: "1", email: "maya@example.com", role: "user" },
        expiresAt: "2030-01-01T00:00:00Z",
      },
      response: { status: 200 },
    });
    renderScreen();
    fill("maya@example.com", password);
    submit();
    expect(await screen.findByText("Logged in as maya@example.com")).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith("/auth/login", {
      body: { email: "maya@example.com", password },
    });
    expect(window.localStorage.getItem("session_token")).toBe("t");
  });

  it("[AC-036] never shows the password after a failed login", async () => {
    const password = crypto.randomUUID();
    post.mockResolvedValue({ error: { code: "INVALID_CREDENTIALS" }, response: { status: 401 } });
    const { container } = renderScreen();
    fill("maya@example.com", password);
    submit();
    expect(await screen.findByText(GENERIC)).toBeInTheDocument();
    expect(container.textContent).not.toContain(password);
  });

  it("[AC-030] returns to the board after login when the visitor came from a vote attempt", async () => {
    post.mockResolvedValue({
      data: {
        token: "t",
        user: { id: "1", email: "maya@example.com", role: "user" },
        expiresAt: "2030-01-01T00:00:00Z",
      },
      response: { status: 200 },
    });
    render(
      <MemoryRouter initialEntries={[{ pathname: "/log-in", state: { fromVote: true } }]}>
        <Routes>
          <Route path="/log-in" element={<LogIn />} />
          <Route path="/board" element={<div>Board page</div>} />
        </Routes>
      </MemoryRouter>,
    );
    fill("maya@example.com", crypto.randomUUID());
    submit();
    expect(await screen.findByText("Board page")).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).toBe("t");
  });

  it("[AC-006] shows one generic message for a wrong password", async () => {
    post.mockResolvedValue({
      error: { code: "INVALID_CREDENTIALS", message: "no" },
      response: { status: 401 },
    });
    renderScreen();
    fill("maya@example.com", crypto.randomUUID());
    submit();
    expect(await screen.findByText(GENERIC)).toBeInTheDocument();
    expect(screen.queryByText(/Logged in as/)).toBeNull();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });

  it("[AC-006] shows the same message for an unknown email", async () => {
    post.mockResolvedValue({
      error: { code: "INVALID_CREDENTIALS", message: "no" },
      response: { status: 401 },
    });
    renderScreen();
    fill("nobody@example.com", crypto.randomUUID());
    submit();
    expect(await screen.findByText(GENERIC)).toBeInTheDocument();
    expect(screen.queryByText(/no account|does not exist|unknown email/i)).toBeNull();
  });

  it("[AC-006] asks for both fields without calling the API", () => {
    renderScreen();
    submit();
    expect(screen.getByText("Enter the email address you signed up with.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-033] shows the try again message when log-in is rate limited", async () => {
    post.mockResolvedValue({ error: { code: "RATE_LIMITED" }, response: { status: 429 } });
    renderScreen();
    fill("maya@example.com", crypto.randomUUID());
    submit();
    expect(await screen.findByText(/Too many log-in attempts/)).toBeInTheDocument();
    expect(screen.getByText(/You can try again in/)).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });

  it("[AC-006] shows a retry message when the API is down and stays logged out", async () => {
    post.mockResolvedValue({ error: { detail: "down" }, response: { status: 503 } });
    renderScreen();
    fill("maya@example.com", crypto.randomUUID());
    submit();
    expect(await screen.findByText(/We couldn't log you in/)).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });
});
