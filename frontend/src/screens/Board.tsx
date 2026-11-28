// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { clearSessionToken, getSessionToken, subscribeSession } from "@/lib/api";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Empty } = UI;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Check, Calendar } = Icons;

const NOW = new Date("2026-11-28T09:00:00Z");
const PAGE_SIZE = 5;
const ME = 7;
const ME_EMAIL = "noor.haddad@example.com";
const VOTE_LIMIT = 5;
const WINDOW_MS = 10000;

const SEED_IDEAS = [
  {
    id: 1,
    author_id: 31,
    title: "Offline mode that syncs when you reconnect",
    description:
      "Let me keep working on the train or in a basement office. Changes should queue locally and merge quietly once the connection comes back, with a clear note when something conflicts.",
    vote_count: 87,
    created_at: "2026-08-02T10:12:00Z",
  },
  {
    id: 2,
    author_id: 12,
    title: "Keyboard shortcuts for everything",
    description:
      "A single question-mark overlay listing every shortcut, and the same keys working on every screen. Power users will thank you.",
    vote_count: 64,
    created_at: "2026-08-27T14:30:00Z",
  },
  {
    id: 3,
    author_id: 44,
    title: "A public roadmap page, grouped by status",
    description:
      "Planned, in progress, shipped. Link each card back to the idea that started it so the people who voted can see what happened.",
    vote_count: 64,
    created_at: "2026-09-11T08:05:00Z",
  },
  {
    id: 4,
    author_id: 7,
    title: "CSV export of all your own data",
    description:
      "One button that downloads everything tied to my account as plain CSV files. No lock-in, no support ticket.",
    vote_count: 41,
    created_at: "2026-09-19T17:48:00Z",
  },
  {
    id: 5,
    author_id: 58,
    title: "A dark theme that follows the system setting",
    description:
      "Respect the operating system preference by default, with a manual override for people who like their evenings bright.",
    vote_count: 39,
    created_at: "2026-10-04T21:20:00Z",
  },
  {
    id: 6,
    author_id: 23,
    title: "Saved filters that live in the URL",
    description:
      "If I can paste a link to a filtered view into chat and my teammate sees exactly the same list, I will stop sending screenshots.",
    vote_count: 27,
    created_at: "2026-10-22T11:02:00Z",
  },
  {
    id: 7,
    author_id: 19,
    title: "Read-only share links",
    description:
      "Hand a stakeholder a link that shows the board without letting them change anything or needing an account.",
    vote_count: 22,
    created_at: "2026-10-30T09:41:00Z",
  },
  {
    id: 8,
    author_id: 66,
    title: "Bulk import from a spreadsheet",
    description:
      "Drop in a sheet with a title column and a description column and get a preview before anything is created.",
    vote_count: 22,
    created_at: "2026-11-09T15:15:00Z",
  },
  {
    id: 9,
    author_id: 37,
    title: "Calendar view for due dates",
    description:
      "A month grid that shows what lands when, so Friday pile-ups are visible on Monday.",
    vote_count: 18,
    created_at: "2026-11-12T13:27:00Z",
  },
  {
    id: 10,
    author_id: 52,
    title: "A smaller default font size on desktop",
    description:
      "The current text is generous on a laptop. A denser default would fit twice as many rows without scrolling.",
    vote_count: 11,
    created_at: "2026-11-19T07:58:00Z",
  },
  {
    id: 11,
    author_id: 28,
    title: "Post to Slack when an idea passes 50 votes",
    description:
      "A quiet one-line message in a channel of our choosing, once, the moment an idea crosses the line.",
    vote_count: 9,
    created_at: "2026-11-21T16:33:00Z",
  },
  {
    id: 12,
    author_id: 71,
    title: "A colour-blind safe palette for charts",
    description:
      "Pair every colour with a pattern or label so the charts read the same for everyone on the team.",
    vote_count: 6,
    created_at: "2026-11-24T12:09:00Z",
  },
  {
    id: 13,
    author_id: 7,
    title: "A printable one-page summary of the top ideas",
    description:
      "Our monthly planning meeting is still on paper. One tidy A4 page with the top ten would help.",
    vote_count: 3,
    created_at: "2026-11-26T16:40:00Z",
  },
  {
    id: 14,
    author_id: 40,
    title: "Rename “ideas” to “proposals”",
    description:
      "Ideas sounds casual; proposals sounds like something a manager will read. Worth a vote to see if others agree.",
    vote_count: 0,
    created_at: "2026-11-27T20:14:00Z",
  },
];

const INITIAL_MY_VOTES = [2, 5, 9];

function compare(a, b) {
  if (b.vote_count !== a.vote_count) return b.vote_count - a.vote_count;
  return new Date(b.created_at) - new Date(a.created_at);
}

function ago(iso) {
  const diff = NOW - new Date(iso);
  const h = Math.floor(diff / 3600000);
  if (h < 1) return "just now";
  if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
  const d = Math.floor(h / 24);
  if (d < 31) return d + (d === 1 ? " day ago" : " days ago");
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function authorLabel(id) {
  if (id === ME) return "You";
  return "Member #" + String(((id * 173) % 9000) + 1000);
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
  const [ideas, setIdeas] = React.useState(SEED_IDEAS);
  const [myVotes, setMyVotes] = React.useState(INITIAL_MY_VOTES);
  const [viewer, setViewer] = React.useState(() =>
    getSessionToken() !== null ? "member" : "visitor",
  );
  const [dataMode, setDataMode] = React.useState("live");
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [promptId, setPromptId] = React.useState(null);
  const [notice, setNotice] = React.useState("");
  const [flashId, setFlashId] = React.useState(null);
  const [limitedUntil, setLimitedUntil] = React.useState(0);
  const [clock, setClock] = React.useState(Date.now());
  const stamps = React.useRef([]);
  const promptRef = React.useRef(null);

  const member = viewer === "member";
  const limited = limitedUntil > clock;

  const sorted = React.useMemo(() => [...ideas].sort(compare), [ideas]);
  const visible = dataMode === "live" ? sorted : [];
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const slice = visible.slice(start, start + PAGE_SIZE);
  const totalVotes = ideas.reduce((n, i) => n + i.vote_count, 0);

  React.useEffect(() => {
    if (!loading) return undefined;
    const t = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(t);
  }, [loading]);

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

  function changeViewer(key) {
    setViewer(key);
    setPromptId(null);
    setNotice(key === "member" ? "Logged in as " + ME_EMAIL + ". You can vote now." : "");
  }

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

  function changeData(key) {
    setDataMode(key);
    setPage(1);
    setPromptId(null);
    if (key === "live") setLoading(true);
  }

  function retry() {
    setDataMode("live");
    setLoading(true);
  }

  function goPage(p) {
    setPage(Math.min(Math.max(1, p), pages));
    setPromptId(null);
  }

  function vote(idea) {
    if (!member || getSessionToken() === null) {
      setViewer("visitor");
      setPromptId(idea.id);
      setNotice("");
      return;
    }
    if (myVotes.includes(idea.id)) {
      setNotice(
        "You have already voted on “" + idea.title + "”. Votes are permanent, one per idea.",
      );
      return;
    }
    const now = Date.now();
    const recent = stamps.current.filter((t) => now - t < WINDOW_MS);
    if (recent.length >= VOTE_LIMIT) {
      stamps.current = recent;
      setClock(now);
      setLimitedUntil(recent[0] + WINDOW_MS);
      return;
    }
    stamps.current = [...recent, now];
    const next = ideas.map((i) => (i.id === idea.id ? { ...i, vote_count: i.vote_count + 1 } : i));
    const rank = [...next].sort(compare).findIndex((i) => i.id === idea.id) + 1;
    const newPage = Math.ceil(rank / PAGE_SIZE);
    setIdeas(next);
    setMyVotes([...myVotes, idea.id]);
    setFlashId(idea.id);
    setNotice(
      "Vote counted for “" +
        idea.title +
        "”. It is now ranked #" +
        rank +
        (newPage !== current ? ", on page " + newPage + "." : "."),
    );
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
    const rank = start + index + 1;
    const voted = member && myVotes.includes(idea.id);
    const mine = idea.author_id === ME && member;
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
              <span>{authorLabel(idea.author_id)}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={idea.created_at}>{ago(idea.created_at)}</time>
              {mine ? <span className="ib-pill ib-pill-solid">Your idea</span> : null}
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
                onClick={() => navigate("log-in")}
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
        {/* Prototype preview controls */}
        <section
          aria-label="Prototype preview controls"
          style={{
            border: "1px dashed var(--brand-fg-muted)",
            borderRadius: 28,
            padding: "12px 18px",
            display: "flex",
            flexWrap: "wrap",
            gap: "12px 24px",
          }}
        >
          <div className="ib-tabs-wrap" role="group" aria-labelledby="pv-viewer">
            <div id="pv-viewer" className="ib-small ib-muted" style={{ marginBottom: 6 }}>
              Prototype: view as
            </div>
            <UI.Tabs
              tabs={[
                { key: "visitor", label: "Visitor" },
                { key: "member", label: "Logged-in member" },
              ]}
              active={viewer}
              onChange={changeViewer}
            />
          </div>
          <div className="ib-tabs-wrap" role="group" aria-labelledby="pv-data">
            <div id="pv-data" className="ib-small ib-muted" style={{ marginBottom: 6 }}>
              Prototype: board state
            </div>
            <UI.Tabs
              tabs={[
                { key: "live", label: "Ideas" },
                { key: "empty", label: "Empty" },
                { key: "offline", label: "Offline" },
              ]}
              active={dataMode}
              onChange={changeData}
            />
          </div>
        </section>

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
                  {member ? ME_EMAIL : "No account needed to read. Log in to vote."}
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
              Open board · {ideas.length} ideas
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

        {/* Stats */}
        <dl
          className="ib-grid3"
          style={{ margin: 0, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}
        >
          {[
            {
              k: "Ideas on the board",
              v: dataMode === "live" ? ideas.length : 0,
              h: "ranked by votes",
            },
            {
              k: "Votes cast",
              v: dataMode === "live" ? totalVotes : 0,
              h: "one per member per idea",
            },
            {
              k: "Your votes",
              v: member ? myVotes.length : "–",
              h: member ? "permanent, no un-voting" : "log in to start voting",
            },
          ].map((s) => (
            <div key={s.k} className="ib-card" style={{ padding: "18px 24px" }}>
              <dt className="ib-small ib-muted">{s.k}</dt>
              <dd style={{ margin: 0 }}>
                <div className="ib-h" style={{ fontSize: 21, lineHeight: 1.3 }}>
                  {s.v}
                </div>
                <div className="ib-small ib-muted">{s.h}</div>
              </dd>
            </div>
          ))}
        </dl>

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
              onClick={() => setLoading(true)}
              disabled={loading || dataMode !== "live"}
            >
              <Icons.Clock className="w-4 h-4" aria-hidden="true" />{" "}
              {loading ? "Refreshing…" : "Refresh board"}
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

          {loading ? (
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
          ) : dataMode === "offline" ? (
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
                <button type="button" className="ib-btn ib-btn-accent" onClick={retry}>
                  Try again
                </button>
              </div>
            </div>
          ) : visible.length === 0 ? (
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
                key={current}
                aria-label={"Ideas ranked by votes, page " + current + " of " + pages}
                style={{ margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 }}
              >
                {slice.map((idea, index) => (
                  <Ticket key={idea.id} idea={idea} index={index} />
                ))}
              </ol>

              <nav
                aria-label="Board pages"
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
                <div style={{ fontSize: 15 }}>
                  <span style={{ fontWeight: 600 }}>
                    Page {current} of {pages}
                  </span>
                  <span className="ib-muted">
                    {" "}
                    · ideas {start + 1}–{start + slice.length} of {visible.length}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 12 }}>
                  <button
                    type="button"
                    className="ib-btn"
                    onClick={() => goPage(current - 1)}
                    disabled={current === 1}
                    style={current === 1 ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
                  >
                    <Icons.ChevronLeft className="w-4 h-4" aria-hidden="true" /> Previous
                  </button>
                  <button
                    type="button"
                    className="ib-btn"
                    onClick={() => goPage(current + 1)}
                    disabled={current === pages}
                    style={current === pages ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
                  >
                    Next <Icons.ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </nav>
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
