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

  it("[AC-029] a visitor who upvotes sends no vote and is prompted to log in or sign up", async () => {
    renderScreen();
    await screen.findByText("Idea title 1");
    fireEvent.click(screen.getByRole("button", { name: /Upvote Idea title 1/ }));
    expect(screen.getByRole("group", { name: "Log in to vote" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Create an account/ })).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("[AC-010] shows a loading state while the ideas load", () => {
    get.mockReturnValue(new Promise(() => {}));
    renderScreen();
    expect(screen.getByLabelText("Loading ideas")).toBeInTheDocument();
  });

  it("[AC-017] shows only the first page, with a way to move to the next page", async () => {
    get.mockResolvedValueOnce({ data: { items: [idea(1), idea(2)], nextCursor: "cursor-2" } });
    renderScreen();
    await screen.findByText("Idea title 1");
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith("/ideas", {
      params: { query: expect.not.objectContaining({ cursor: expect.anything() }) },
    });
    expect(screen.queryByText("Idea title 3")).toBeNull();
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  });

  it("[AC-017] requests the next page from the cursor and shows only that page", async () => {
    get.mockResolvedValueOnce({ data: { items: [idea(1), idea(2)], nextCursor: "cursor-2" } });
    get.mockResolvedValueOnce({ data: { items: [idea(3), idea(4)], nextCursor: null } });
    renderScreen();
    await screen.findByText("Idea title 1");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("Idea title 4")).toBeInTheDocument();
    expect(get).toHaveBeenLastCalledWith("/ideas", {
      params: { query: expect.objectContaining({ cursor: "cursor-2" }) },
    });
    expect(titles()).toEqual(["Idea title 3", "Idea title 4"]);
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeEnabled();
  });

  it("[AC-017] shows no page controls when everything fits on one page", async () => {
    renderScreen();
    await screen.findByText("Idea title 1");
    expect(screen.queryByRole("button", { name: "Next page" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Previous page" })).toBeNull();
  });

  it("[AC-018] goes back to the previous page and shows its ideas again", async () => {
    get.mockResolvedValueOnce({ data: { items: [idea(1), idea(2)], nextCursor: "cursor-2" } });
    get.mockResolvedValueOnce({ data: { items: [idea(3), idea(4)], nextCursor: null } });
    get.mockResolvedValueOnce({ data: { items: [idea(1), idea(2)], nextCursor: "cursor-2" } });
    renderScreen();
    await screen.findByText("Idea title 1");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await screen.findByText("Idea title 3");
    fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
    await screen.findByText("Idea title 1");
    expect(titles()).toEqual(["Idea title 1", "Idea title 2"]);
    expect(get).toHaveBeenCalledTimes(3);
    expect(get).toHaveBeenLastCalledWith("/ideas", {
      params: { query: expect.not.objectContaining({ cursor: expect.anything() }) },
    });
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();
  });

  it("[AC-017] keeps the current page and says so when the next page cannot be loaded", async () => {
    get.mockResolvedValueOnce({ data: { items: [idea(1), idea(2)], nextCursor: "cursor-2" } });
    get.mockRejectedValueOnce(new Error("offline"));
    renderScreen();
    await screen.findByText("Idea title 1");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText(/couldn’t load that page/)).toBeInTheDocument();
    expect(titles()).toEqual(["Idea title 1", "Idea title 2"]);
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

function titles() {
  return screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
}

describe("Board read-only ideas", () => {
  it("[AC-022] offers no edit or delete control on an idea, even when logged in", async () => {
    window.localStorage.setItem("token", crypto.randomUUID());
    renderScreen();
    await screen.findByText("Idea title 1");
    expect(screen.queryByRole("button", { name: /edit|delete|remove/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /edit|delete|remove/i })).toBeNull();
  });
});

describe("Board upvote-only controls", () => {
  it("[AC-032] offers an upvote control and no downvote control on every idea", async () => {
    renderScreen();
    await screen.findByText("Idea title 1");
    expect(screen.getAllByRole("button", { name: /^Upvote / })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /downvote|down vote/i })).toBeNull();
  });

  it("[AC-031] offers no control to remove the vote on an idea already voted on", async () => {
    window.localStorage.setItem("session_token", crypto.randomUUID());
    post.mockResolvedValue({ data: idea(1, 10), response: { status: 200 } });
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /^Upvote Idea title 1/ }));
    await screen.findByRole("button", { name: "You voted for Idea title 1" });
    expect(
      screen.queryByRole("button", { name: /remove|undo|unvote|un-vote|cancel|downvote/i }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: /^Upvote Idea title 1/ })).toBeNull();
  });
});

describe("Board vote count", () => {
  it("[AC-015] shows 0 on an idea that has no votes", async () => {
    get.mockResolvedValue({ data: { items: [idea(1, 0)], nextCursor: null } });
    renderScreen();
    await screen.findByText("Idea title 1");
    const count = screen.getByLabelText("0 votes");
    expect(count).toHaveTextContent(/^0$/);
    expect(screen.getByText("Idea title 1").closest("li")).toContainElement(count);
  });

  it("[AC-016] shows on each idea the count the API gives for it", async () => {
    get.mockResolvedValue({
      data: { items: [idea(1, 1), idea(2, 7), idea(3, 0)], nextCursor: null },
    });
    renderScreen();
    await screen.findByText("Idea title 1");
    const countOf = (n: number) =>
      screen
        .getByText("Idea title " + n)
        .closest("li")!
        .querySelector(".ib-count")!.textContent;
    expect(countOf(1)).toBe("1");
    expect(countOf(2)).toBe("7");
    expect(countOf(3)).toBe("0");
    expect(screen.getByLabelText("1 vote")).toBeInTheDocument();
  });
});

describe("Board ranking", () => {
  it("[AC-012] shows ideas from the highest vote count to the lowest, with each count", async () => {
    get.mockResolvedValue({
      data: { items: [idea(1, 30), idea(2, 12), idea(3, 0)], nextCursor: null },
    });
    renderScreen();
    await screen.findByText("Idea title 1");
    expect(titles()).toEqual(["Idea title 1", "Idea title 2", "Idea title 3"]);
    expect(screen.getByLabelText("30 votes")).toBeInTheDocument();
    expect(screen.getByLabelText("12 votes")).toBeInTheDocument();
    expect(screen.getByLabelText("0 votes")).toBeInTheDocument();
    expect(screen.getByText("#1").closest("li")).toHaveTextContent("Idea title 1");
    expect(screen.getByText("#3").closest("li")).toHaveTextContent("Idea title 3");
  });

  it("[AC-013] keeps the order the API gives for ideas with the same vote count", async () => {
    const newer = { ...idea(2, 5), createdAt: "2026-11-02T10:00:00Z" };
    const older = { ...idea(1, 5), createdAt: "2026-11-01T10:00:00Z" };
    get.mockResolvedValue({ data: { items: [newer, older], nextCursor: null } });
    renderScreen();
    await screen.findByText("Idea title 1");
    expect(titles()).toEqual(["Idea title 2", "Idea title 1"]);
  });

  it("[AC-018] numbers the ranking continuously across pages", async () => {
    get.mockResolvedValueOnce({ data: { items: [idea(1, 9), idea(2, 8)], nextCursor: "c" } });
    get.mockResolvedValueOnce({ data: { items: [idea(3, 7), idea(4, 6)], nextCursor: "d" } });
    renderScreen();
    await screen.findByText("Idea title 1");
    expect(screen.getByText("#1").closest("li")).toHaveTextContent("Idea title 1");
    expect(screen.getByText("#2").closest("li")).toHaveTextContent("Idea title 2");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await screen.findByText("Idea title 3");
    expect(titles()).toEqual(["Idea title 3", "Idea title 4"]);
    expect(screen.getByText("#3").closest("li")).toHaveTextContent("Idea title 3");
    expect(screen.getByText("#4").closest("li")).toHaveTextContent("Idea title 4");
    expect(screen.queryByText("#1")).toBeNull();
  });

  it("[AC-014] fetches fresh data when the board is refreshed, so a new vote moves the idea", async () => {
    get.mockResolvedValueOnce({ data: { items: [idea(1, 5), idea(2, 4)], nextCursor: null } });
    get.mockResolvedValueOnce({ data: { items: [idea(2, 5), idea(1, 5)], nextCursor: null } });
    renderScreen();
    await screen.findByText("Idea title 1");
    expect(titles()).toEqual(["Idea title 1", "Idea title 2"]);
    fireEvent.click(screen.getByRole("button", { name: "Refresh board" }));
    await waitFor(() => expect(titles()).toEqual(["Idea title 2", "Idea title 1"]));
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("[AC-014] fetches the ranking again when the board is loaded again", async () => {
    get.mockResolvedValueOnce({ data: { items: [idea(1, 5)], nextCursor: null } });
    const first = renderScreen();
    expect(await screen.findByLabelText("5 votes")).toBeInTheDocument();
    first.unmount();
    get.mockResolvedValueOnce({ data: { items: [idea(1, 6)], nextCursor: null } });
    renderScreen();
    expect(await screen.findByLabelText("6 votes")).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe("Board upvote", () => {
  function signIn() {
    window.localStorage.setItem("session_token", crypto.randomUUID());
  }

  it("[AC-036] never shows an email address on the board", async () => {
    signIn();
    const { container } = renderScreen();
    await screen.findByText("Idea title 1");
    expect(container.textContent).not.toMatch(/\S+@\S+\.\S+/);
  });

  it("[AC-038] a rejected session is dropped and the user is asked to log in", async () => {
    signIn();
    post.mockResolvedValue({ error: { code: "NOT_AUTHENTICATED" }, response: { status: 401 } });
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /^Upvote Idea title 1/ }));
    expect(await screen.findByRole("group", { name: "Log in to vote" })).toBeInTheDocument();
    expect(window.localStorage.getItem("session_token")).toBeNull();
  });

  it("[AC-024] adds exactly one vote and shows that the user has voted", async () => {
    signIn();
    post.mockResolvedValue({ data: idea(1, 10), response: { status: 200 } });
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /^Upvote Idea title 1/ }));
    expect(
      await screen.findByRole("button", { name: "You voted for Idea title 1" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith("/ideas/{idea_id}/vote", {
      params: { path: { idea_id: "idea-1" } },
    });
    expect(screen.getByLabelText("10 votes")).toBeInTheDocument();
    expect(screen.getByText("Vote counted for “Idea title 1”.")).toBeInTheDocument();
  });

  it("[AC-025] counts a vote on the user's own idea like any other", async () => {
    signIn();
    get.mockResolvedValue({ data: { items: [idea(1, 0)], nextCursor: null } });
    post.mockResolvedValue({ data: idea(1, 1), response: { status: 200 } });
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /^Upvote Idea title 1/ }));
    expect(await screen.findByLabelText("1 vote")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "You voted for Idea title 1" })).toBeInTheDocument();
  });

  it("[AC-026] sends one request for repeated clicks while a vote is pending", async () => {
    signIn();
    let finish: (value: unknown) => void = () => {};
    post.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderScreen();
    const button = await screen.findByRole("button", { name: /^Upvote Idea title 1/ });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.click(button);
    expect(post).toHaveBeenCalledTimes(1);
    finish({ data: idea(1, 10), response: { status: 200 } });
    expect(await screen.findByLabelText("10 votes")).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("[AC-026] shows the already-voted message and sends nothing on a second click", async () => {
    signIn();
    post.mockResolvedValue({ data: idea(1, 10), response: { status: 200 } });
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /^Upvote Idea title 1/ }));
    fireEvent.click(await screen.findByRole("button", { name: "You voted for Idea title 1" }));
    expect(await screen.findByText(/You have already voted on “Idea title 1”/)).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("10 votes")).toBeInTheDocument();
  });

  it("[AC-026] shows the already-voted message when the server says it already has the vote", async () => {
    signIn();
    post.mockResolvedValue({ error: { code: "ALREADY_VOTED" }, response: { status: 409 } });
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /^Upvote Idea title 1/ }));
    expect(await screen.findByText(/You have already voted on “Idea title 1”/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "You voted for Idea title 1" })).toBeInTheDocument();
    expect(screen.getByLabelText("9 votes")).toBeInTheDocument();
  });

  it("[AC-033] says to try again later and keeps the count when voting is rate limited", async () => {
    signIn();
    post.mockResolvedValue({ error: { code: "RATE_LIMITED" }, response: { status: 429 } });
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /^Upvote Idea title 1/ }));
    expect(await screen.findByText(/Try again in/)).toBeInTheDocument();
    expect(screen.getByLabelText("9 votes")).toBeInTheDocument();
  });

  it("[AC-024] keeps the count and says so when the vote cannot be sent", async () => {
    signIn();
    post.mockRejectedValue(new Error("offline"));
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /^Upvote Idea title 1/ }));
    expect(await screen.findByText(/could not be sent/)).toBeInTheDocument();
    expect(screen.getByLabelText("9 votes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Upvote Idea title 1/ })).toBeInTheDocument();
  });
});

describe("Board one vote per idea", () => {
  function signIn() {
    window.localStorage.setItem("session_token", crypto.randomUUID());
  }

  it("[AC-027] keeps the stored count when the server rejects a second vote", async () => {
    signIn();
    get.mockResolvedValue({ data: { items: [idea(1, 4)], nextCursor: null } });
    post.mockResolvedValue({ error: { code: "ALREADY_VOTED" }, response: { status: 409 } });
    renderScreen();
    fireEvent.click(await screen.findByRole("button", { name: /^Upvote Idea title 1/ }));
    expect(await screen.findByText(/You have already voted on “Idea title 1”/)).toBeInTheDocument();
    expect(screen.getByLabelText("4 votes")).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("[AC-027] shows the stored count, raised by at most 1, after a double-click", async () => {
    signIn();
    get.mockResolvedValue({ data: { items: [idea(1, 4)], nextCursor: null } });
    let finish: (value: unknown) => void = () => {};
    post.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderScreen();
    const button = await screen.findByRole("button", { name: /^Upvote Idea title 1/ });
    fireEvent.click(button);
    fireEvent.click(button);
    finish({ data: idea(1, 5), response: { status: 200 } });
    expect(await screen.findByLabelText("5 votes")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "You voted for Idea title 1" }));
    expect(await screen.findByText(/You have already voted on “Idea title 1”/)).toBeInTheDocument();
    expect(screen.getByLabelText("5 votes")).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("[AC-028] counts one vote on each of several different ideas", async () => {
    signIn();
    get.mockResolvedValue({
      data: { items: [idea(1, 0), idea(2, 0), idea(3, 0)], nextCursor: null },
    });
    post.mockImplementation(
      async (_path: string, opts: { params: { path: { idea_id: string } } }) => ({
        data: { ...idea(Number(opts.params.path.idea_id.split("-")[1]), 1) },
        response: { status: 200 },
      }),
    );
    renderScreen();
    for (const n of [1, 2, 3]) {
      fireEvent.click(
        await screen.findByRole("button", { name: new RegExp("^Upvote Idea title " + n) }),
      );
      expect(
        await screen.findByRole("button", { name: "You voted for Idea title " + n }),
      ).toBeInTheDocument();
    }
    expect(post).toHaveBeenCalledTimes(3);
    expect(screen.getAllByLabelText("1 vote")).toHaveLength(3);
    expect(screen.queryByText(/already voted/)).toBeNull();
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
    await screen.findAllByRole("button", { name: /^Upvote / });
    // The board reloads in the background after the log out and redraws its cards,
    // so click a fresh button each time until the prompt shows.
    await waitFor(() => {
      fireEvent.click(screen.getAllByRole("button", { name: /^Upvote / })[0]);
      expect(screen.getByRole("group", { name: "Log in to vote" })).toBeInTheDocument();
    });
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
