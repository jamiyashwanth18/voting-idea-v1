import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/api/client";

import PostIdea from "./PostIdea";

vi.mock("@/api/client", () => ({ api: { POST: vi.fn() } }));

const post = vi.mocked(api.POST) as unknown as ReturnType<typeof vi.fn>;

function fill(title: string, description: string) {
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: title } });
  fireEvent.change(screen.getByLabelText("Short description"), { target: { value: description } });
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: /Post idea/ }));
}

function renderScreen() {
  return render(
    <MemoryRouter>
      <PostIdea />
    </MemoryRouter>,
  );
}

describe("PostIdea", () => {
  beforeEach(() => {
    post.mockReset();
    window.localStorage.clear();
    window.localStorage.setItem("session_token", crypto.randomUUID());
  });

  it("[AC-019] posts the idea and shows it is on the board with 0 votes", async () => {
    post.mockResolvedValue({
      data: { id: "1", title: "Dark mode", description: "Easier on the eyes", voteCount: 0 },
      response: { status: 201 },
    });
    renderScreen();
    fill("  Dark mode ", "Easier on the eyes");
    submit();
    expect(await screen.findByText("Posted: “Dark mode”")).toBeInTheDocument();
    expect(screen.getByText(/on the board with 0 votes/)).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith("/ideas", {
      body: { title: "Dark mode", description: "Easier on the eyes" },
    });
    expect(screen.getByLabelText("Title")).toHaveValue("");
  });

  it("[AC-019] accepts a title of 100 and a description of 500 characters", async () => {
    post.mockResolvedValue({
      data: { id: "1", title: "t", description: "d", voteCount: 0 },
      response: { status: 201 },
    });
    renderScreen();
    fill("a".repeat(100), "b".repeat(500));
    submit();
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
  });

  it("[AC-020] rejects a title over 100 characters, says which field, keeps input", () => {
    renderScreen();
    fill("a".repeat(101), "A description");
    submit();
    expect(
      screen.getByText(/The title is 101 characters and the limit is 100/),
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Title")).toHaveValue("a".repeat(101));
    expect(screen.getByLabelText("Short description")).toHaveValue("A description");
  });

  it("[AC-020] rejects a description over 500 characters, says which field", () => {
    renderScreen();
    fill("A title", "b".repeat(501));
    submit();
    expect(
      screen.getByText(/The description is 501 characters and the limit is 500/),
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Title")).toHaveValue("A title");
  });

  it("[AC-020] rejects an empty title and an empty description", () => {
    renderScreen();
    submit();
    expect(screen.getByText(/Give your idea a title/)).toBeInTheDocument();
    expect(screen.getByText(/Add a short description/)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-020] shows the server message when it rejects the idea and keeps the input", async () => {
    post.mockResolvedValue({
      error: { code: "IDEA_INVALID", message: "Title is not valid." },
      response: { status: 422 },
    });
    renderScreen();
    fill("A title", "A description");
    submit();
    expect(await screen.findByText("Title is not valid.")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("A title");
    expect(screen.getByLabelText("Short description")).toHaveValue("A description");
  });

  it("[AC-020] shows an error and keeps the input when the API is down", async () => {
    post.mockRejectedValue(new Error("network"));
    renderScreen();
    fill("A title", "A description");
    submit();
    expect(
      await screen.findByText(/did not answer, so your idea was not posted/),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("A title");
  });

  it("[AC-033] shows the try again message and keeps the input when posting is rate limited", async () => {
    post.mockResolvedValue({ error: { code: "RATE_LIMITED" }, response: { status: 429 } });
    renderScreen();
    fill("A title", "A description");
    submit();
    expect(await screen.findByText(/Try again in a moment/)).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveValue("A title");
    expect(screen.getByLabelText("Short description")).toHaveValue("A description");
  });

  it("[AC-021] prompts to log in when there is no session and posts nothing", () => {
    window.localStorage.clear();
    renderScreen();
    expect(screen.getByText("Log in to post an idea")).toBeInTheDocument();
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-021] prompts to log in and keeps the draft when the server refuses the session", async () => {
    post.mockResolvedValue({
      error: { code: "NOT_AUTHENTICATED", message: "Your session has ended. Log in again." },
      response: { status: 401 },
    });
    renderScreen();
    fill("A title", "A description");
    submit();
    expect(await screen.findByText("Log in to post an idea")).toBeInTheDocument();
    expect(screen.getByText(/Your draft is kept/)).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });
});
