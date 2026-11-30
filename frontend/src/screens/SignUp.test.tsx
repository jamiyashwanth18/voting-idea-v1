import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";

import SignUp from "./SignUp";

vi.mock("@/api/client", () => ({ api: { POST: vi.fn() } }));

const post = vi.mocked(api.POST) as unknown as ReturnType<typeof vi.fn>;

function fill(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "Create account" }));
}

function renderScreen() {
  return render(
    <MemoryRouter>
      <SignUp />
    </MemoryRouter>,
  );
}

describe("SignUp", () => {
  beforeEach(() => {
    post.mockReset();
    window.localStorage.clear();
  });

  it("[AC-001] creates the account and shows the user logged in", async () => {
    const password = crypto.randomUUID();
    post.mockResolvedValue({
      data: { token: "t", user: { id: "1", email: "new@example.com", role: "user" } },
      response: { status: 201 },
    });
    renderScreen();
    fill("new@example.com", password);
    submit();
    expect(await screen.findByText("Account created. You're logged in.")).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith("/auth/signup", {
      body: { email: "new@example.com", password },
    });
    expect(window.localStorage.getItem("session_token")).toBe("t");
  });

  it("[AC-002] shows the email already in use message and keeps the input", async () => {
    const password = crypto.randomUUID();
    post.mockResolvedValue({
      error: { code: "EMAIL_IN_USE", message: "taken" },
      response: { status: 409 },
    });
    renderScreen();
    fill("Maya@Example.com", password);
    submit();
    expect(await screen.findByText(/This email is already in use/)).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toHaveValue("Maya@Example.com");
    expect(screen.getByLabelText("Password")).toHaveValue(password);
  });

  it("[AC-003] rejects an invalid email without calling the API", () => {
    renderScreen();
    fill("not-an-email", crypto.randomUUID());
    submit();
    expect(screen.getByText(/doesn't look like an email address/)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-003] rejects empty fields and says what to correct", () => {
    renderScreen();
    submit();
    expect(screen.getByText("Enter your email address.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-003] rejects a password that is too short", () => {
    renderScreen();
    fill("a@example.com", "short");
    submit();
    expect(
      screen.getByText("Your password is 5 characters long. Use at least 8."),
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-003] shows the server message when it rejects the input", async () => {
    post.mockResolvedValue({
      error: {
        code: "SIGNUP_INVALID",
        message: "Enter a valid email address and a password of at least 8 characters.",
      },
      response: { status: 422 },
    });
    renderScreen();
    fill("a@example.com", crypto.randomUUID());
    submit();
    await waitFor(() =>
      expect(
        screen.getByText("Enter a valid email address and a password of at least 8 characters."),
      ).toBeInTheDocument(),
    );
    expect(screen.getByLabelText("Email address")).toHaveValue("a@example.com");
  });

  it("[AC-033] shows the try again message when sign-up is rate limited", async () => {
    post.mockResolvedValue({ error: { code: "RATE_LIMITED" }, response: { status: 429 } });
    renderScreen();
    fill("a@example.com", crypto.randomUUID());
    submit();
    expect(await screen.findByText(/Too many attempts. Try again in/)).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });

  it("[AC-001] shows an error and keeps the input when the API is down", async () => {
    post.mockResolvedValue({ error: { detail: "down" }, response: { status: 503 } });
    renderScreen();
    fill("a@example.com", crypto.randomUUID());
    submit();
    expect(await screen.findByText(/We couldn't create your account/)).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toHaveValue("a@example.com");
  });
});
