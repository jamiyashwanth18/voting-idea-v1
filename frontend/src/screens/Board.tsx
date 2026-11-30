// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { clearSessionToken, getSessionToken, subscribeSession } from "@/lib/api";

const { Empty } = UI;

const { Check, Calendar } = Icons;

const PAGE_SIZE = 20;
const VOTE_LIMIT = 5;
const WINDOW_MS = 10000;

function ago(iso) {
  const diff = Date.now() - new Date(iso);
  const h = Math.floor(diff / 3600000);
  if (h < 1) return "just now";
  if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
  const d = Math.floor(h / 24);
  if (d < 31) return d + (d === 1 ? " day ago" : " days ago");
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

const CSS = `
.ib-root{--font-h:${"__H__"};--font-b:${"__B__"};background:var(--brand-bg);color:var(--brand-fg);font-family:var(--font-b);font-size:16px;line-height:1.5;padding:28px 16px;min-height:100%;font-variant-numeric:tabular-nums}
.ib-root *{box-sizing:border-box}
.ib-wrap{max-width:640px;margin:0 auto;display:flex;flex-direction:column;gap:28px}
.ib-h{font-family:var(--font-h);font-weight:700;margin:0;letter-spacing:-0.01em}
.ib-muted{color:var(--brand-fg-muted)}
.ib-small{font-size:13px;line-height:1.4}
.ib-card{border:1px solid var(--line);border-radius:28px;background:var(--surface)}
.ib-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:6px 18px;border-radius:999px;border:1px solid var(--brand-fg);background:transparent;color:var(--brand-fg);font:600 15px/1.2 var(--font-b);cursor:pointer;text-decoration:none;transition:background-color 400ms cubic-bezier(0.6,0,0.2,1),color 400ms cubic-bezier(0.6,0,0.2,1),border-color 400ms cubic-bezier(0.6,0,0.2,1),transform 400ms cubic-bezier(0.6,0,0.2,1)}
.ib-btn:hover{background:var(--brand-fg);color:var(--brand-bg)}
.ib-btn:active{transform:scale(0.97)}
.ib-btn[disabled],.ib-btn[aria-disabled="true"]{cursor:not-allowed}
.ib-btn-accent{background:var(--brand-accent);border-color:var(--brand-accent);color:var(--brand-bg)}
.ib-btn-accent:hover{background:var(--brand-fg);border-color:var(--brand-fg);color:var(--brand-bg)}
.ib-btn-quiet{border-color:var(--line)}
.ib-btn-quiet[disabled]{opacity:0.55}
.ib-root :focus-visible{outline:2px solid var(--brand-accent);outline-offset:3px}
.ib-pill{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:13px;line-height:1.2;font-weight:600}
.ib-pill-solid{background:var(--brand-fg);color:var(--brand-bg);border-color:var(--brand-fg)}
.ib-ticket{position:relative;display:grid;grid-template-columns:116px 1fr;border:1px solid var(--line);border-radius:28px;background:var(--surface);animation:ib-in 450ms cubic-bezier(0.6,0,0.2,1) both;transition:border-color 400ms cubic-bezier(0.6,0,0.2,1),background-color 400ms cubic-bezier(0.6,0,0.2,1)}
.ib-ticket:hover{border-color:var(--brand-fg)}
.ib-ticket.ib-flash{animation:ib-flash 1800ms cubic-bezier(0.6,0,0.2,1) both}
.ib-stub{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:18px 12px;border-right:1px dashed var(--brand-fg-muted)}
.ib-stub::before,.ib-stub::after{content:"";position:absolute;right:-10px;width:20px;height:20px;border-radius:50%;background:var(--brand-bg);border:1px solid var(--line)}
.ib-stub::before{top:-10px;clip-path:inset(50% 0 0 0)}
.ib-stub::after{bottom:-10px;clip-path:inset(0 0 50% 0)}
.ib-vote{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:44px;width:100%;padding:6px 12px;border-radius:999px;border:1px solid var(--brand-accent);background:transparent;color:var(--brand-accent);font:600 15px/1.2 var(--font-b);cursor:pointer;transition:background-color 400ms cubic-bezier(0.6,0,0.2,1),color 400ms cubic-bezier(0.6,0,0.2,1),transform 400ms cubic-bezier(0.6,0,0.2,1)}
.ib-vote:hover{background:var(--brand-accent);color:var(--brand-bg)}
.ib-vote:active{transform:scale(0.96)}
.ib-vote[aria-pressed="true"]{background:var(--brand-fg);border-color:var(--brand-fg);color:var(--brand-bg);cursor:default}
.ib-vote[aria-disabled="true"]:not([aria-pressed="true"]){border-color:var(--line);color:var(--brand-fg-muted);cursor:not-allowed;background:transparent}
.ib-count{font-family:var(--font-h);font-weight:700;font-size:21px;line-height:1}
.ib-prompt{border:1px solid var(--brand-accent);border-radius:28px;background:var(--brand-bg);padding:18px 24px;animation:ib-in 450ms cubic-bezier(0.6,0,0.2,1) both}
.ib-skel{background:var(--line);border-radius:999px;animation:ib-pulse 1800ms cubic-bezier(0.6,0,0.2,1) infinite}
.ib-tabs-wrap button{min-height:44px}
@keyframes ib-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes ib-flash{0%{background:var(--line);transform:translateY(0)}100%{background:var(--surface)}}
@keyframes ib-pulse{0%,100%{opacity:1}50%{opacity:0.45}}
@media (max-width:480px){.ib-ticket{grid-template-columns:96px 1fr}.ib-hero-title{font-size:63px}.ib-grid3{grid-template-columns:1fr !important}}
@media (prefers-reduced-motion:reduce){.ib-root *,.ib-root *::before,.ib-root *::after{animation-duration:0.01ms !important;animation-iteration-count:1 !important;transition-duration:0.01ms !important}}
`;

export default function Screen() {
  const navigate = useNavigate();
  const [ideas, setIdeas] = React.useState([]);
  const [nextCursor, setNextCursor] = React.useState(null);
  const [pages, setPages] = React.useState([{ cursor: null, start: 0 }]);
  const [pageIndex, setPageIndex] = React.useState(0);
  const [myVotes, setMyVotes] = React.useState([]);
  const [viewer, setViewer] = React.useState(() =>
    getSessionToken() !== null ? "member" : "visitor",
  );
  const [status, setStatus] = React.useState("loading");
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [promptId, setPromptId] = React.useState(null);
  const [notice, setNotice] = React.useState("");
  const [flashId, setFlashId] = React.useState(null);
  const [limitedUntil, setLimitedUntil] = React.useState(0);
  const [clock, setClock] = React.useState(Date.now());
  const stamps = React.useRef([]);
  const pendingVotes = React.useRef(new Set());
  const promptRef = React.useRef(null);
  const requestId = React.useRef(0);

  const member = viewer === "member";
  const limited = limitedUntil > clock;

  function toIdea(item) {
    return {
      id: item.id,
      title: item.title,
      description: item.description,
      vote_count: item.voteCount,
      created_at: item.createdAt,
    };
  }

  async function fetchPage(cursor) {
    const query = cursor ? { limit: PAGE_SIZE, cursor } : { limit: PAGE_SIZE };
    const { data } = await api.GET("/ideas", { params: { query } });
    if (!data) throw new Error("The ideas could not be loaded");
    return data;
  }

  // The first page: the board as the server ranks it. No login is needed to read it.
  async function loadFirst(mode) {
    const id = ++requestId.current;
    // When the viewer changes, keep the board on screen while the list reloads in the background.
    if (mode !== "keep") setStatus("loading");
    try {
      const data = await fetchPage(null);
      if (id !== requestId.current) return;
      setIdeas(data.items.map(toIdea));
      setMyVotes(data.items.filter((i) => i.hasVoted).map((i) => i.id));
      setNextCursor(data.nextCursor ?? null);
      setPages([{ cursor: null, start: 0 }]);
      setPageIndex(0);
      setStatus("ready");
    } catch {
      if (id === requestId.current) setStatus("error");
    }
  }

  // One page is shown at a time. The next page continues the ranking from the cursor of this
  // one; the previous page is fetched again from the cursor it was first opened with.
  async function goToPage(target) {
    if (loadingMore || target < 0) return;
    if (target > pageIndex && !nextCursor) return;
    const entry =
      target > pageIndex
        ? { cursor: nextCursor, start: pages[pageIndex].start + ideas.length }
        : pages[target];
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const data = await fetchPage(entry.cursor);
      if (id !== requestId.current) return;
      setIdeas(data.items.map(toIdea));
      setMyVotes((prev) => [
        ...new Set([...prev, ...data.items.filter((i) => i.hasVoted).map((i) => i.id)]),
      ]);
      setNextCursor(data.nextCursor ?? null);
      setPages([...pages.slice(0, target), entry]);
      setPageIndex(target);
    } catch {
      if (id === requestId.current) {
        setNotice("We couldn’t load that page of ideas. Check your connection and try again.");
      }
    } finally {
      setLoadingMore(false);
    }
  }

  // Load again when the viewer changes: a member's list says which ideas they voted for.
  const loadedViewer = React.useRef(null);
  React.useEffect(() => {
    const changed = loadedViewer.current !== null && loadedViewer.current !== viewer;
    loadedViewer.current = viewer;
    loadFirst(changed ? "keep" : undefined);
  }, [viewer]);

  React.useEffect(() => {
    if (!limitedUntil) return undefined;
    const t = setInterval(() => {
      const n = Date.now();
      setClock(n);
      if (n >= limitedUntil) setLimitedUntil(0);
    }, 250);
    return () => clearInterval(t);
  }, [limitedUntil]);

  React.useEffect(() => {
    if (promptId !== null && promptRef.current) promptRef.current.focus();
  }, [promptId]);

  // The session token is the truth: a login, a log out or an expired session changes it,
  // and the board follows. A vote or post after the session ended then asks to log in.
  React.useEffect(
    () =>
      subscribeSession(() => {
        setViewer(getSessionToken() !== null ? "member" : "visitor");
        setPromptId(null);
      }),
    [],
  );

  async function logOut() {
    try {
      await api.POST("/auth/logout");
    } catch {
      // The API is unreachable: the session still ends on this device.
    }
    clearSessionToken();
    setViewer("visitor");
    setPromptId(null);
    setNotice("You are logged out. Your session on this device has ended.");
  }

  function alreadyVoted(idea) {
    setMyVotes((prev) => (prev.includes(idea.id) ? prev : [...prev, idea.id]));
    setNotice("You have already voted on “" + idea.title + "”. Votes are permanent, one per idea.");
  }

  async function vote(idea) {
    if (!member || getSessionToken() === null) {
      setViewer("visitor");
      setPromptId(idea.id);
      setNotice("");
      return;
    }
    if (myVotes.includes(idea.id)) {
      alreadyVoted(idea);
      return;
    }
    // Repeated clicks while a vote for this idea is on its way send nothing more.
    if (pendingVotes.current.has(idea.id)) return;
    const now = Date.now();
    const recent = stamps.current.filter((t) => now - t < WINDOW_MS);
    if (recent.length >= VOTE_LIMIT) {
      stamps.current = recent;
      setClock(now);
      setLimitedUntil(recent[0] + WINDOW_MS);
      return;
    }
    stamps.current = [...recent, now];
    pendingVotes.current.add(idea.id);
    try {
      const { data, response } = await api.POST("/ideas/{idea_id}/vote", {
        params: { path: { idea_id: idea.id } },
      });
      const code = response ? response.status : 0;
      if (data) {
        setIdeas((prev) =>
          prev.map((i) => (i.id === idea.id ? { ...i, vote_count: data.voteCount } : i)),
        );
        setMyVotes((prev) => (prev.includes(idea.id) ? prev : [...prev, idea.id]));
        setFlashId(idea.id);
        setNotice("Vote counted for “" + idea.title + "”.");
      } else if (code === 409) {
        alreadyVoted(idea);
      } else if (code === 401) {
        clearSessionToken();
        setViewer("visitor");
        setPromptId(idea.id);
        setNotice("");
      } else if (code === 429) {
        const until = Date.now() + WINDOW_MS;
        setClock(Date.now());
        setLimitedUntil(until);
      } else if (code === 404) {
        setNotice("“" + idea.title + "” no longer exists. Refresh the board.");
      } else {
        setNotice("Your vote for “" + idea.title + "” could not be sent. Try again.");
      }
    } catch {
      setNotice("Your vote for “" + idea.title + "” could not be sent. Try again.");
    } finally {
      pendingVotes.current.delete(idea.id);
    }
  }

  const secondsLeft = Math.max(1, Math.ceil((limitedUntil - clock) / 1000));

  const rootStyle = {
    "--brand-bg": brand.backgroundColor,
    "--brand-fg": brand.primaryColor,
    "--brand-fg-muted":
      "color-mix(in srgb, " + brand.primaryColor + " 80%, " + brand.backgroundColor + ")",
    "--brand-accent": brand.accentColor,
    "--brand-neutral": brand.neutralColor,
    "--line": "color-mix(in srgb, " + brand.primaryColor + " 28%, " + brand.backgroundColor + ")",
    "--surface": "color-mix(in srgb, " + brand.primaryColor + " 6%, " + brand.backgroundColor + ")",
  };

  const css = CSS.replace("__H__", brand.fontHeading).replace("__B__", brand.fontBody);

  function Ticket({ idea, index }) {
    const rank = pages[pageIndex].start + index + 1;
    const voted = member && myVotes.includes(idea.id);
    const blocked = member && limited && !voted;
    return (
      <li style={{ listStyle: "none", animationDelay: index * 60 + "ms" }} className="contents">
        <div
          className={"ib-ticket" + (flashId === idea.id ? " ib-flash" : "")}
          style={{ animationDelay: index * 60 + "ms" }}
        >
          <div className="ib-stub">
            <span
              className="ib-count"
              aria-label={idea.vote_count + (idea.vote_count === 1 ? " vote" : " votes")}
            >
              {idea.vote_count}
            </span>
            <span className="ib-small ib-muted" aria-hidden="true">
              {idea.vote_count === 1 ? "vote" : "votes"}
            </span>
            <button
              type="button"
              className="ib-vote"
              aria-pressed={voted}
              aria-disabled={voted || blocked ? "true" : "false"}
              aria-label={
                voted
                  ? "You voted for " + idea.title
                  : "Upvote " + idea.title + ", currently " + idea.vote_count + " votes"
              }
              onClick={() => {
                if (!blocked) vote(idea);
              }}
            >
              {voted ? (
                <>
                  <Icons.Check className="w-4 h-4" aria-hidden="true" />
                  <span>Voted</span>
                </>
              ) : (
                <>
                  <Icons.ChevronDown
                    className="w-4 h-4"
                    aria-hidden="true"
                    style={{ transform: "rotate(180deg)" }}
                  />
                  <span>Upvote</span>
                </>
              )}
            </button>
          </div>
          <div
            style={{
              padding: "18px 24px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
              minWidth: 0,
            }}
          >
            <div
              className="ib-small ib-muted"
              style={{ display: "flex", flexWrap: "wrap", gap: "6px 12px", alignItems: "center" }}
            >
              <span style={{ fontWeight: 700, color: "var(--brand-fg)" }}>#{rank}</span>
              <time dateTime={idea.created_at}>{ago(idea.created_at)}</time>
            </div>
            <h3 className="ib-h" style={{ fontSize: 21, lineHeight: 1.2 }}>
              {idea.title}
            </h3>
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>{idea.description}</p>
          </div>
        </div>
        {promptId === idea.id && !member ? (
          <div
            className="ib-prompt"
            role="group"
            aria-label="Log in to vote"
            tabIndex={-1}
            ref={promptRef}
            style={{ marginTop: 12 }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                alignItems: "flex-start",
              }}
            >
              <h4 className="ib-h" style={{ fontSize: 17, lineHeight: 1.3 }}>
                Log in to vote on “{idea.title}”
              </h4>
              <button
                type="button"
                className="ib-btn ib-btn-quiet"
                style={{ padding: 6, minWidth: 44 }}
                aria-label="Dismiss the log in prompt"
                onClick={() => setPromptId(null)}
              >
                <Icons.X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p style={{ margin: "6px 0 16px", fontSize: 16 }}>
              Only members can vote, so every vote is one real person. Your vote has not been
              counted yet. After you log in you will come straight back to this board.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <button
                type="button"
                className="ib-btn ib-btn-accent"
                onClick={() => navigate("log-in", { fromVote: true })}
              >
                Log in <Icons.ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button type="button" className="ib-btn" onClick={() => navigate("sign-up")}>
                Create an account
              </button>
            </div>
          </div>
        ) : null}
      </li>
    );
  }

  return (
    <div className="ib-root" style={rootStyle}>
      <style>{css}</style>
      <div className="ib-wrap">
        {/* Header: session */}
        <header style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            className="ib-card"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "12px 12px 12px 24px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
              <Icons.User className="w-5 h-5" aria-hidden="true" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>
                  {member ? "Logged in" : "Browsing as a visitor"}
                </div>
                <div className="ib-small ib-muted" style={{ overflowWrap: "anywhere" }}>
                  {member ? "You can vote on ideas." : "No account needed to read. Log in to vote."}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {member ? (
                <button type="button" className="ib-btn" onClick={logOut}>
                  Log out
                </button>
              ) : (
                <>
                  <button type="button" className="ib-btn" onClick={() => navigate("log-in")}>
                    Log in
                  </button>
                  <button type="button" className="ib-btn" onClick={() => navigate("sign-up")}>
                    Sign up
                  </button>
                </>
              )}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16, padding: "0 6px" }}>
            <span className="ib-pill" style={{ alignSelf: "flex-start" }}>
              Open board
            </span>
            <h1 className="ib-h ib-hero-title" style={{ fontSize: 63, lineHeight: 1 }}>
              The idea board
            </h1>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5, maxWidth: 520 }}>
              Every idea here was posted by a member and ranked by the votes of other members. The
              most-voted rise to the top; when votes tie, the newest goes first.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <button
                type="button"
                className="ib-btn ib-btn-accent"
                onClick={() => navigate("post-idea")}
              >
                <Icons.Plus className="w-4 h-4" aria-hidden="true" /> Post an idea
              </button>
              <button
                type="button"
                className="ib-btn ib-btn-quiet"
                onClick={() => navigate("how-it-works")}
              >
                How it works
              </button>
            </div>
          </div>
        </header>

        {/* Board */}
        <main style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: 12,
            }}
          >
            <div>
              <h2 className="ib-h" style={{ fontSize: 21, lineHeight: 1.3 }}>
                Ranked by votes
              </h2>
              <p className="ib-small ib-muted" style={{ margin: 0 }}>
                Highest first. Ties go to the newest idea.
              </p>
            </div>
            <button
              type="button"
              className="ib-btn ib-btn-quiet"
              onClick={loadFirst}
              disabled={status === "loading"}
            >
              <Icons.Clock className="w-4 h-4" aria-hidden="true" />{" "}
              {status === "loading" ? "Refreshing…" : "Refresh board"}
            </button>
          </div>

          <div
            role="status"
            aria-live="polite"
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            {notice ? (
              <div
                className="ib-card"
                style={{
                  padding: "12px 18px",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                  fontSize: 15,
                  animation: "ib-in 450ms cubic-bezier(0.6,0,0.2,1) both",
                }}
              >
                <Icons.CheckCircle
                  className="w-5 h-5"
                  aria-hidden="true"
                  style={{ flexShrink: 0, marginTop: 1 }}
                />
                <span style={{ flex: 1 }}>{notice}</span>
                <button
                  type="button"
                  className="ib-btn ib-btn-quiet"
                  style={{ padding: 6, minHeight: 44, minWidth: 44 }}
                  aria-label="Dismiss this message"
                  onClick={() => setNotice("")}
                >
                  <Icons.X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
            {limited ? (
              <div
                className="ib-card"
                style={{
                  padding: "12px 18px",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontSize: 15,
                  borderColor: "var(--brand-accent)",
                }}
              >
                <Icons.Clock className="w-5 h-5" aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Slow down a little.</strong> That was a lot of votes in a few seconds, so
                  voting is paused. Try again in {secondsLeft}s. Nothing was lost.
                </span>
              </div>
            ) : null}
          </div>

          {status === "loading" ? (
            <div
              aria-busy="true"
              aria-label="Loading ideas"
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              {[0, 1, 2, 3, 4].map((n) => (
                <div key={n} className="ib-ticket" style={{ animationDelay: n * 60 + "ms" }}>
                  <div className="ib-stub">
                    <div className="ib-skel" style={{ width: 32, height: 18 }} />
                    <div className="ib-skel" style={{ width: "100%", height: 44 }} />
                  </div>
                  <div
                    style={{
                      padding: "18px 24px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    <div className="ib-skel" style={{ width: "30%", height: 12 }} />
                    <div className="ib-skel" style={{ width: "75%", height: 18 }} />
                    <div className="ib-skel" style={{ width: "95%", height: 12 }} />
                  </div>
                </div>
              ))}
              <span className="ib-small ib-muted">Fetching the latest ranking…</span>
            </div>
          ) : status === "error" ? (
            <div
              className="ib-card"
              style={{
                padding: 28,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                borderColor: "var(--brand-accent)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Icons.AlertCircle className="w-6 h-6" aria-hidden="true" />
                <h3 className="ib-h" style={{ fontSize: 21 }}>
                  The board didn’t load
                </h3>
              </div>
              <p style={{ margin: 0, fontSize: 16 }}>
                We couldn’t reach the server just now, so the ranking below would be out of date. No
                votes or ideas were changed. Check your connection and try again.
              </p>
              <div>
                <button type="button" className="ib-btn ib-btn-accent" onClick={loadFirst}>
                  Try again
                </button>
              </div>
            </div>
          ) : ideas.length === 0 ? (
            <div className="ib-card" style={{ padding: 28 }}>
              <UI.Empty
                title="No ideas yet. Yours could be the first."
                description="The board is empty, so there is nothing to rank. Post a title and a short description and it will appear here with 0 votes, ready for the first upvote."
                action={
                  <button
                    type="button"
                    className="ib-btn ib-btn-accent"
                    onClick={() => navigate("post-idea")}
                  >
                    <Icons.Plus className="w-4 h-4" aria-hidden="true" /> Post the first idea
                  </button>
                }
              />
            </div>
          ) : (
            <>
              <ol
                aria-label="Ideas ranked by votes"
                style={{ margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 }}
              >
                {ideas.map((idea, index) => (
                  <Ticket key={idea.id} idea={idea} index={index} />
                ))}
              </ol>

              {pageIndex > 0 || nextCursor ? (
                <nav
                  aria-label="Board pages"
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    className="ib-btn"
                    onClick={() => goToPage(pageIndex - 1)}
                    disabled={loadingMore || pageIndex === 0}
                  >
                    Previous page
                  </button>
                  <span className="ib-small ib-muted">
                    {loadingMore ? "Loading…" : "Page " + (pageIndex + 1)}
                  </span>
                  <button
                    type="button"
                    className="ib-btn"
                    onClick={() => goToPage(pageIndex + 1)}
                    disabled={loadingMore || !nextCursor}
                  >
                    Next page
                  </button>
                </nav>
              ) : null}
            </>
          )}
        </main>

        {/* Footer */}
        <footer
          style={{
            borderTop: "1px solid var(--line)",
            paddingTop: 24,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <h2 className="ib-h" style={{ fontSize: 17 }}>
            House rules, in short
          </h2>
          <ul
            style={{
              margin: 0,
              paddingLeft: 18,
              fontSize: 15,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <li>One vote per idea, and votes can’t be taken back. There are no downvotes.</li>
            <li>Ideas can’t be edited or deleted once posted, not even by their author.</li>
            <li>Members’ email addresses are never shown on the board.</li>
          </ul>
          <div>
            <button
              type="button"
              className="ib-btn ib-btn-quiet"
              onClick={() => navigate("how-it-works")}
            >
              Read how it works <Icons.ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
