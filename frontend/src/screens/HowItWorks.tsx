// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Tabs } = UI;

const GUIDE_TABS = [
  { key: "join", label: "Join" },
  { key: "post", label: "Post" },
  { key: "vote", label: "Vote" },
  { key: "ranking", label: "Ranking" },
];

const GUIDE = {
  join: {
    heading: "Browse first, join when you are ready",
    lead: "Anyone can read the board. An account is only needed to post an idea or cast a vote.",
    steps: [
      {
        t: "Sign up with your email and a password",
        d: "Each email address can have one account, whatever the letter case. If something is off, the form tells you what to correct.",
      },
      {
        t: "Log in whenever you come back",
        d: "Use the same email and password. If either is wrong you will see one general message, so nobody can learn which emails have accounts.",
      },
      {
        t: "Log out when you are done",
        d: "Logging out ends your session straight away. Sessions also expire after a while, and then you log in again before posting or voting.",
      },
    ],
  },
  post: {
    heading: "Say it short, and say it once",
    lead: "An idea is a title and a short description. You must be logged in to post one.",
    steps: [
      {
        t: "Write a title of up to 100 characters",
        d: "A title that names the idea in one line. It cannot be empty.",
      },
      {
        t: "Add a description of up to 500 characters",
        d: "Enough to explain why it matters. If a field is too long or empty, nothing is lost: your text stays in the form while you fix it.",
      },
      {
        t: "Post it and watch it appear",
        d: "Your idea lands on the board with 0 votes and your account as its author. After that it is permanent: ideas cannot be edited or deleted.",
      },
    ],
  },
  vote: {
    heading: "One vote per idea, no take-backs",
    lead: "Voting is how the board decides what rises. It is deliberately simple.",
    steps: [
      {
        t: "Log in, then press upvote",
        d: "If you are not logged in, pressing upvote asks you to log in or sign up. After you log in, you return to the board and can vote.",
      },
      {
        t: "Your vote adds exactly 1",
        d: "You can vote on any idea, including your own. Once you have voted, the idea shows it and pressing again changes nothing.",
      },
      {
        t: "There is no undo and no downvote",
        d: "Only an upvote is offered. Votes stay as cast, so counts mean the same thing for everyone.",
      },
    ],
  },
  ranking: {
    heading: "How the board is ordered",
    lead: "The order is the same for every visitor, and it updates as votes come in.",
    steps: [
      {
        t: "Most votes first",
        d: "Each idea shows its vote count, starting at 0. The idea with the most votes sits at the top.",
      },
      {
        t: "Newest first when votes are tied",
        d: "If two ideas have the same count, the more recently posted one is listed above the other.",
      },
      {
        t: "Pages keep the board quick",
        d: "You see the first page, then move to the next. The ranking carries on across pages without repeating or skipping an idea.",
      },
    ],
  },
};

const RULES = [
  {
    id: "r1",
    title: "Titles run up to 100 characters",
    body: "Keep the headline of your idea within about 100 characters.",
    tag: "Posting",
  },
  {
    id: "r2",
    title: "Descriptions run up to 500 characters",
    body: "A short description, within about 500 characters.",
    tag: "Posting",
  },
  {
    id: "r3",
    title: "One vote per idea",
    body: "You can vote once on each idea, and as many different ideas as you like.",
    tag: "Voting",
  },
  {
    id: "r4",
    title: "Votes are upvotes only",
    body: "You cannot remove a vote and there are no downvotes.",
    tag: "Voting",
  },
  {
    id: "r5",
    title: "Ideas cannot be edited or deleted",
    body: "Not even by the person who posted them, so votes always refer to the idea as it was voted on.",
    tag: "Posting",
  },
  {
    id: "r6",
    title: "There is no password reset in this version",
    body: "If you forget your password, the account cannot be recovered. Choose one you will remember or keep it in a password manager.",
    tag: "Heads up",
    warn: true,
  },
  {
    id: "r7",
    title: "One account per email address",
    body: "Signing up again with an email already in use does not create a second account.",
    tag: "Account",
  },
  {
    id: "r8",
    title: "Browsing is open, acting is not",
    body: "Visitors can read every idea. Posting and voting need you to be logged in.",
    tag: "Account",
  },
  {
    id: "r9",
    title: "Rapid repeated attempts are paused",
    body: "If you sign up, log in, post or vote too many times in a short window, you will be asked to try again later. Normal use never hits this.",
    tag: "Account",
  },
];

const EASE = "cubic-bezier(0.6, 0, 0.2, 1)";

export default function Screen() {
  const navigate = useNavigate();
  const [tab, setTab] = React.useState("join");
  const [query, setQuery] = React.useState("");

  const fg = brand.primaryColor;
  const accent = brand.accentColor;
  const bg = "var(--brand-bg, " + brand.backgroundColor + ")";
  const line = "1px solid " + fg;

  const guide = GUIDE[tab];
  const q = query.trim().toLowerCase();
  const shown = RULES.filter(
    (r) => !q || (r.title + " " + r.body + " " + r.tag).toLowerCase().includes(q),
  );

  const btnBase = {
    minHeight: 44,
    paddingLeft: 24,
    paddingRight: 24,
    borderRadius: 9999,
    fontSize: 16,
    fontWeight: 600,
    fontFamily: brand.fontBody,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    transition: "background-color 400ms " + EASE + ", color 400ms " + EASE,
  };

  return (
    <div
      style={{
        backgroundColor: bg,
        color: fg,
        fontFamily: brand.fontBody,
        fontSize: 17,
        lineHeight: 1.5,
        minHeight: "100%",
      }}
    >
      <style>{`
        .hiw-btn:focus-visible, .hiw-input:focus-visible, .hiw-tabs button:focus-visible { outline: 3px solid ${accent}; outline-offset: 3px; }
        .hero .hiw-btn:focus-visible { outline-color: ${brand.backgroundColor}; }
        .hiw-solid:hover { background-color: ${fg} !important; }
        .hiw-ghost:hover { background-color: ${fg} !important; color: ${brand.backgroundColor} !important; }
        .hiw-light:hover { background-color: transparent !important; color: ${brand.backgroundColor} !important; }
        .hiw-tabs button { min-height: 44px; font-family: ${brand.fontBody}; font-size: 16px; color: ${fg}; transition: background-color 400ms ${EASE}, color 400ms ${EASE}; }
        .hiw-tabs [role="tablist"], .hiw-tabs > div { flex-wrap: wrap; }
        .hiw-panel { animation: hiwIn 450ms ${EASE} both; }
        .hiw-rule { animation: hiwIn 450ms ${EASE} both; }
        @keyframes hiwIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .hiw-h1 { font-size: 63px; line-height: 1.05; overflow-wrap: anywhere; }
        @media (prefers-reduced-motion: reduce) {
          .hiw-panel, .hiw-rule { animation: none; }
          .hiw-btn, .hiw-tabs button { transition: none !important; }
        }
      `}</style>

      <main
        style={{
          maxWidth: 640,
          margin: "0 auto",
          padding: "24px 16px 28px",
          display: "flex",
          flexDirection: "column",
          gap: 28,
        }}
      >
        {/* Hero band */}
        <section
          className="hero"
          aria-labelledby="hiw-title"
          style={{
            backgroundColor: fg,
            color: brand.backgroundColor,
            borderRadius: 28,
            padding: 28,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <span
            style={{
              alignSelf: "flex-start",
              border: "1px solid " + brand.backgroundColor,
              borderRadius: 9999,
              padding: "6px 12px",
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            Usage guide · Version 1
          </span>
          <h1
            id="hiw-title"
            className="hiw-h1"
            style={{ fontFamily: brand.fontHeading, fontWeight: 800, margin: 0 }}
          >
            How the board works
          </h1>
          <p style={{ margin: 0, fontSize: 17, maxWidth: 480 }}>
            Browse ideas, post your own, and back the ones you want to see win. Four minutes of
            reading covers every rule.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <button
              type="button"
              className="hiw-btn hiw-light"
              onClick={() => navigate("sign-up")}
              style={{
                ...btnBase,
                backgroundColor: brand.backgroundColor,
                color: fg,
                border: "1px solid " + brand.backgroundColor,
              }}
            >
              Create an account
              <Icons.ArrowRight aria-hidden="true" style={{ width: 18, height: 18 }} />
            </button>
            <button
              type="button"
              className="hiw-btn hiw-light"
              onClick={() => navigate("board")}
              style={{
                ...btnBase,
                backgroundColor: "transparent",
                color: brand.backgroundColor,
                border: "1px solid " + brand.backgroundColor,
              }}
            >
              See the idea board
            </button>
          </div>
        </section>

        {/* Top bar: step tabs */}
        <section
          aria-labelledby="hiw-steps"
          style={{ display: "flex", flexDirection: "column", gap: 18 }}
        >
          <h2
            id="hiw-steps"
            style={{ fontFamily: brand.fontHeading, fontSize: 21, fontWeight: 700, margin: 0 }}
          >
            Pick a part of the board
          </h2>
          <div className="hiw-tabs">
            <Tabs tabs={GUIDE_TABS} active={tab} onChange={setTab} />
          </div>

          <div
            key={tab}
            className="hiw-panel"
            role="region"
            aria-label={GUIDE_TABS.find((t) => t.key === tab).label + " guide"}
            style={{
              border: line,
              borderRadius: 28,
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 18,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <h3
                style={{ fontFamily: brand.fontHeading, fontSize: 21, fontWeight: 700, margin: 0 }}
              >
                {guide.heading}
              </h3>
              <p style={{ margin: 0, fontSize: 16 }}>{guide.lead}</p>
            </div>
            <ol
              style={{
                listStyle: "none",
                margin: 0,
                padding: 0,
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              {guide.steps.map((s, i) => (
                <li key={s.t} style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                  <span
                    aria-hidden="true"
                    style={{
                      flex: "0 0 auto",
                      width: 28,
                      height: 28,
                      borderRadius: 9999,
                      backgroundColor: accent,
                      color: brand.backgroundColor,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 15,
                      fontWeight: 700,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {i + 1}
                  </span>
                  <div>
                    <p style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
                      <span className="sr-only">Step {i + 1}: </span>
                      {s.t}
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: 15 }}>{s.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Rules grid with search */}
        <section
          aria-labelledby="hiw-rules"
          style={{ display: "flex", flexDirection: "column", gap: 18 }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <h2
              id="hiw-rules"
              style={{ fontFamily: brand.fontHeading, fontSize: 21, fontWeight: 700, margin: 0 }}
            >
              The rules at a glance
            </h2>
            <p style={{ margin: 0, fontSize: 15 }}>
              Short answers to what people ask most. Type a word to narrow them down.
            </p>
          </div>

          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            style={{ display: "flex", flexDirection: "column", gap: 6 }}
          >
            <label htmlFor="hiw-find" style={{ fontSize: 13, fontWeight: 600 }}>
              Find a rule
            </label>
            <div style={{ position: "relative" }}>
              <Icons.Search
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: 18,
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: 18,
                  height: 18,
                }}
              />
              <input
                id="hiw-find"
                className="hiw-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Try “password”, “vote” or “100”"
                autoComplete="off"
                style={{
                  width: "100%",
                  minHeight: 48,
                  borderRadius: 28,
                  border: line,
                  backgroundColor: "transparent",
                  color: fg,
                  fontFamily: brand.fontBody,
                  fontSize: 16,
                  padding: "12px 18px 12px 48px",
                }}
              />
            </div>
          </form>

          <p
            aria-live="polite"
            style={{ margin: 0, fontSize: 13, fontVariantNumeric: "tabular-nums" }}
          >
            {q
              ? shown.length + " of " + RULES.length + " rules match “" + query.trim() + "”"
              : "Showing all " + RULES.length + " rules"}
          </p>

          {shown.length === 0 ? (
            <div
              role="status"
              style={{
                border: "1px dashed " + fg,
                borderRadius: 28,
                padding: 24,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                alignItems: "flex-start",
              }}
            >
              <p
                style={{ margin: 0, fontFamily: brand.fontHeading, fontSize: 21, fontWeight: 700 }}
              >
                No rule mentions “{query.trim()}”
              </p>
              <p style={{ margin: 0, fontSize: 15 }}>
                Try a shorter word like “vote” or “edit”, or clear the search to see every rule.
              </p>
              <button
                type="button"
                className="hiw-btn hiw-ghost"
                onClick={() => setQuery("")}
                style={{ ...btnBase, backgroundColor: "transparent", color: fg, border: line }}
              >
                Clear search
              </button>
            </div>
          ) : (
            <ul
              style={{
                listStyle: "none",
                margin: 0,
                padding: 0,
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: 12,
              }}
            >
              {shown.map((r) => (
                <li
                  key={r.id}
                  className="hiw-rule"
                  style={{
                    border: r.warn ? "1px solid " + accent : line,
                    borderRadius: 22,
                    padding: 18,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    backgroundColor: r.warn ? accent : "transparent",
                    color: r.warn ? brand.backgroundColor : fg,
                    gridColumn: r.warn ? "1 / -1" : "auto",
                  }}
                >
                  <span
                    style={{
                      alignSelf: "flex-start",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      border: "1px solid " + (r.warn ? brand.backgroundColor : fg),
                      borderRadius: 9999,
                      padding: "6px 12px",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {r.warn ? (
                      <Icons.AlertCircle aria-hidden="true" style={{ width: 14, height: 14 }} />
                    ) : null}
                    {r.tag}
                  </span>
                  <div>
                    <h3
                      style={{
                        fontFamily: brand.fontHeading,
                        fontSize: 17,
                        fontWeight: 700,
                        margin: 0,
                      }}
                    >
                      {r.title}
                    </h3>
                    <p style={{ margin: "6px 0 0", fontSize: 15 }}>{r.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Footer call to action */}
        <footer
          aria-labelledby="hiw-ready"
          style={{
            borderTop: line,
            paddingTop: 28,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <h2
              id="hiw-ready"
              style={{ fontFamily: brand.fontHeading, fontSize: 21, fontWeight: 700, margin: 0 }}
            >
              Ready to take part?
            </h2>
            <p style={{ margin: 0, fontSize: 16 }}>
              Sign up takes an email and a password. Already have an account? Log in and head
              straight to posting.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <button
              type="button"
              className="hiw-btn hiw-solid"
              onClick={() => navigate("sign-up")}
              style={{
                ...btnBase,
                backgroundColor: accent,
                color: brand.backgroundColor,
                border: "1px solid " + accent,
              }}
            >
              <Icons.User aria-hidden="true" style={{ width: 18, height: 18 }} />
              Sign up
            </button>
            <button
              type="button"
              className="hiw-btn hiw-ghost"
              onClick={() => navigate("log-in")}
              style={{ ...btnBase, backgroundColor: "transparent", color: fg, border: line }}
            >
              Log in
            </button>
            <button
              type="button"
              className="hiw-btn hiw-ghost"
              onClick={() => navigate("post-idea")}
              style={{ ...btnBase, backgroundColor: "transparent", color: fg, border: line }}
            >
              <Icons.Plus aria-hidden="true" style={{ width: 18, height: 18 }} />
              Post an idea
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
