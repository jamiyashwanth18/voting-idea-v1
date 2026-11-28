// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Button, Input, Textarea, Label, Avatar } = UI;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Plus, Check, User, Clock, ArrowLeft, ArrowRight, AlertCircle, CheckCircle } = Icons;

const TITLE_MAX = 100;
const DESC_MAX = 500;
const RATE_LIMIT = 3;
const RATE_WINDOW_MS = 60000;
const ME = { email: "maya.okafor@northfield.example", name: "Maya Okafor" };

const EASE = "cubic-bezier(0.6, 0, 0.2, 1)";

export default function Screen() {
  const navigate = useNavigate();
  const [view, setView] = React.useState("in"); // in | out | offline
  const [title, setTitle] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [attempted, setAttempted] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [success, setSuccess] = React.useState(null);
  const [serverError, setServerError] = React.useState(false);
  const [posted, setPosted] = React.useState([]);
  const [stamps, setStamps] = React.useState([]);
  const [now, setNow] = React.useState(Date.now());
  const [refused, setRefused] = React.useState(false);
  const [windowPassed, setWindowPassed] = React.useState(false);
  const timerRef = React.useRef(null);

  const P = brand.primaryColor;
  const A = brand.accentColor;
  const BG = brand.backgroundColor;
  const tint = (n) => `color-mix(in srgb, ${P} ${n}%, transparent)`;
  const line = `1px solid ${tint(30)}`;

  // Ticker only runs while a rate-limit window is open; cleaned up on unmount.
  React.useEffect(() => {
    if (stamps.length === 0) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [stamps.length]);

  React.useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const active = stamps.filter((s) => now - s < RATE_WINDOW_MS);
  const limited = active.length >= RATE_LIMIT;
  const retrySecs = limited
    ? Math.max(1, Math.ceil((Math.min(...active) + RATE_WINDOW_MS - now) / 1000))
    : 0;

  React.useEffect(() => {
    if (refused && !limited) {
      setRefused(false);
      setWindowPassed(true);
    }
  }, [refused, limited]);

  React.useEffect(() => {
    if (success) {
      const el = document.getElementById("pi-success");
      if (el) el.focus();
    }
  }, [success]);

  const titleLen = title.length;
  const descLen = desc.length;
  const titleBlank = title.trim().length === 0;
  const descBlank = desc.trim().length === 0;

  let titleError = "";
  if (titleLen > TITLE_MAX)
    titleError = `The title is ${titleLen} characters and the limit is ${TITLE_MAX}. Cut ${titleLen - TITLE_MAX} to continue.`;
  else if (attempted && titleBlank)
    titleError = "Give your idea a title. It is the first thing people see on the board.";
  let descError = "";
  if (descLen > DESC_MAX)
    descError = `The description is ${descLen} characters and the limit is ${DESC_MAX}. Cut ${descLen - DESC_MAX} to continue.`;
  else if (attempted && descBlank)
    descError = "Add a short description so people know what they are voting for.";

  const focusId = (id) => {
    const el = document.getElementById(id);
    if (el) el.focus();
  };

  const submit = (e) => {
    e.preventDefault();
    if (submitting) return;
    setAttempted(true);
    setSuccess(null);
    setServerError(false);
    setWindowPassed(false);

    const tErr = titleBlank || titleLen > TITLE_MAX;
    const dErr = descBlank || descLen > DESC_MAX;
    if (tErr) {
      focusId("pi-title");
      return;
    }
    if (dErr) {
      focusId("pi-desc");
      return;
    }

    const t = Date.now();
    setNow(t);
    const open = stamps.filter((s) => t - s < RATE_WINDOW_MS);
    if (open.length >= RATE_LIMIT) {
      setRefused(true);
      return;
    }

    const snapshot = { title: title.trim(), description: desc.trim() };
    setSubmitting(true);
    timerRef.current = setTimeout(() => {
      setSubmitting(false);
      if (view === "offline") {
        setServerError(true);
        return;
      }
      const stamp = Date.now();
      setNow(stamp);
      setStamps((s) => [...s.filter((x) => stamp - x < RATE_WINDOW_MS), stamp]);
      const idea = { id: stamp, ...snapshot };
      setPosted((list) => [idea, ...list]);
      setSuccess(idea);
      setTitle("");
      setDesc("");
      setAttempted(false);
    }, 800);
  };

  const counter = (n, max, id) => {
    const over = n > max;
    return (
      <span
        id={id}
        style={{
          fontSize: 13,
          fontVariantNumeric: "tabular-nums",
          fontWeight: over ? 700 : 500,
          color: over ? A : P,
        }}
      >
        {n} / {max}
        {over ? ` · ${n - max} over` : ""}
      </span>
    );
  };

  const fieldStyle = (hasError) => ({
    width: "100%",
    borderRadius: 28,
    border: `1px solid ${hasError ? A : P}`,
    backgroundColor: tint(4),
    color: P,
    fontFamily: brand.fontBody,
    fontSize: 17,
    padding: "16px 18px",
    lineHeight: 1.4,
    outlineOffset: 3,
  });

  const labelStyle = { fontFamily: brand.fontBody, fontSize: 16, fontWeight: 700, color: P };

  const btnBase = {
    borderRadius: 9999,
    padding: "12px 24px",
    minHeight: 44,
    fontFamily: brand.fontBody,
    fontSize: 16,
    fontWeight: 600,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    cursor: "pointer",
  };
  const primaryBtn = { ...btnBase, backgroundColor: A, color: BG, border: `1px solid ${A}` };
  const secondaryBtn = {
    ...btnBase,
    backgroundColor: "transparent",
    color: P,
    border: `1px solid ${P}`,
  };

  const linkBtn = {
    background: "none",
    border: "none",
    padding: "6px 0",
    minHeight: 44,
    color: P,
    fontFamily: brand.fontBody,
    fontSize: 16,
    fontWeight: 600,
    textDecoration: "underline",
    textUnderlineOffset: 4,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
  };

  const errLine = (id, msg) => (
    <p
      id={id}
      style={{
        display: "flex",
        gap: 6,
        alignItems: "flex-start",
        margin: "6px 0 0",
        fontSize: 15,
        color: A,
        fontWeight: 600,
        lineHeight: 1.4,
      }}
    >
      <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0" style={{ marginTop: 2 }} />
      <span>
        <span className="sr-only">Problem: </span>
        {msg}
      </span>
    </p>
  );

  const previewTitle = title.trim() || "Your title appears here";
  const previewDesc =
    desc.trim() ||
    "Your description appears here, in the same words and line breaks people will read on the board.";
  const hasTitle = title.trim().length > 0;
  const hasDesc = desc.trim().length > 0;

  const ideaCard = (idea, key, fresh) => (
    <article
      key={key}
      className={fresh ? "pi-enter" : undefined}
      style={{
        display: "flex",
        gap: 16,
        border: line,
        borderRadius: 28,
        padding: 18,
        backgroundColor: tint(4),
      }}
    >
      <div
        style={{
          flex: "0 0 64px",
          height: 64,
          borderRadius: 20,
          border: `1px solid ${P}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: P,
        }}
      >
        <span
          style={{
            fontFamily: brand.fontHeading,
            fontSize: 21,
            fontWeight: 800,
            lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          0
        </span>
        <span style={{ fontSize: 13 }}>votes</span>
      </div>
      <div style={{ minWidth: 0 }}>
        <h3
          style={{
            fontFamily: brand.fontHeading,
            fontSize: 21,
            fontWeight: 700,
            lineHeight: 1.2,
            margin: 0,
            color: P,
            overflowWrap: "anywhere",
          }}
        >
          {idea.title}
        </h3>
        <p
          style={{
            fontSize: 16,
            lineHeight: 1.5,
            margin: "6px 0 12px",
            color: P,
            overflowWrap: "anywhere",
          }}
        >
          {idea.description}
        </p>
        <p
          style={{
            fontSize: 13,
            margin: 0,
            color: P,
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <User aria-hidden="true" className="w-4 h-4" /> {ME.name} · just now
        </p>
      </div>
    </article>
  );

  const viewOptions = [
    { key: "in", label: "Logged in" },
    { key: "out", label: "Logged out" },
    { key: "offline", label: "Board unreachable" },
  ];

  return (
    <div
      className="pi"
      style={{
        fontFamily: brand.fontBody,
        color: P,
        backgroundColor: BG,
        fontSize: 17,
        lineHeight: 1.5,
      }}
    >
      <style>{`
        .pi *:focus-visible { outline: 2px solid ${P}; outline-offset: 3px; }
        .pi .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
        .pi-btn { transition: background-color 400ms ${EASE}, color 400ms ${EASE}, border-color 400ms ${EASE}, opacity 400ms ${EASE}; }
        .pi-primary:hover:not(:disabled) { background-color: ${P} !important; border-color: ${P} !important; }
        .pi-secondary:hover:not(:disabled) { background-color: ${P} !important; color: ${BG} !important; }
        .pi-btn:active:not(:disabled) { opacity: 0.85; }
        .pi-btn:disabled { opacity: 0.7; cursor: progress; }
        .pi-field { transition: border-color 400ms ${EASE}, background-color 400ms ${EASE}; }
        .pi-field::placeholder { color: ${P}; opacity: 0.6; }
        .pi-enter { animation: pi-enter 450ms ${EASE} both; }
        .pi-spin { width: 16px; height: 16px; border-radius: 9999px; border: 2px solid ${BG}; border-right-color: transparent; animation: pi-spin 1800ms linear infinite; }
        @keyframes pi-enter { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        @keyframes pi-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
          .pi-btn, .pi-field { transition: none; }
          .pi-enter, .pi-spin { animation: none; }
        }
      `}</style>

      <div
        style={{
          maxWidth: 640,
          margin: "0 auto",
          padding: "28px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 28,
        }}
      >
        {/* Hero band */}
        <header style={{ backgroundColor: P, color: BG, borderRadius: 28, padding: 28 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              borderRadius: 9999,
              border: `1px solid ${BG}`,
              padding: "6px 12px",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <Plus aria-hidden="true" className="w-4 h-4" /> Voting idea V1 · New idea
          </span>
          <h1
            style={{
              fontFamily: brand.fontHeading,
              fontSize: 63,
              fontWeight: 800,
              lineHeight: 1,
              margin: "18px 0 12px",
            }}
          >
            Post an idea
          </h1>
          <p style={{ fontSize: 17, margin: 0, maxWidth: 520 }}>
            A title and a few sentences. Once it is on the board, nobody can edit or delete it, so
            read it over before you post.
          </p>
        </header>

        <main style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          {view === "out" ? (
            <section
              aria-labelledby="pi-out-h"
              className="pi-enter"
              style={{ border: line, borderRadius: 28, padding: 28, backgroundColor: tint(6) }}
            >
              <h2
                id="pi-out-h"
                style={{
                  fontFamily: brand.fontHeading,
                  fontSize: 21,
                  fontWeight: 700,
                  margin: "0 0 12px",
                }}
              >
                Log in to post an idea
              </h2>
              <p style={{ fontSize: 17, margin: "0 0 24px" }}>
                Anyone can read the board, but posting takes an account. Nothing was posted.
                {hasTitle || hasDesc
                  ? " Your draft is kept and will be here when you come back."
                  : ""}
              </p>
              {(hasTitle || hasDesc) && (
                <p
                  style={{
                    fontSize: 15,
                    margin: "0 0 24px",
                    border: line,
                    borderRadius: 20,
                    padding: 12,
                    overflowWrap: "anywhere",
                  }}
                >
                  <strong>Draft:</strong> {title.trim() || "Untitled"}
                </p>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                <Button
                  type="button"
                  className="pi-btn pi-primary"
                  style={primaryBtn}
                  onClick={() => navigate("log-in")}
                >
                  Log in
                </Button>
                <Button
                  type="button"
                  className="pi-btn pi-secondary"
                  style={secondaryBtn}
                  onClick={() => navigate("sign-up")}
                >
                  Create an account
                </Button>
              </div>
            </section>
          ) : (
            <form
              onSubmit={submit}
              noValidate
              aria-labelledby="pi-form-h"
              style={{
                border: line,
                borderRadius: 28,
                padding: 28,
                backgroundColor: tint(6),
                display: "flex",
                flexDirection: "column",
                gap: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <h2
                  id="pi-form-h"
                  style={{
                    fontFamily: brand.fontHeading,
                    fontSize: 21,
                    fontWeight: 700,
                    margin: 0,
                  }}
                >
                  Write it up
                </h2>
                <span
                  style={{ display: "inline-flex", alignItems: "center", gap: 12, fontSize: 15 }}
                >
                  <Avatar name={ME.name} />
                  <span>
                    Posting as <strong>{ME.email}</strong>
                  </span>
                </span>
              </div>

              {success && (
                <div
                  id="pi-success"
                  tabIndex={-1}
                  role="status"
                  className="pi-enter"
                  style={{
                    border: `1px solid ${P}`,
                    borderRadius: 22,
                    padding: 16,
                    backgroundColor: tint(10),
                    display: "flex",
                    gap: 12,
                    alignItems: "flex-start",
                  }}
                >
                  <CheckCircle
                    aria-hidden="true"
                    className="w-5 h-5 shrink-0"
                    style={{ marginTop: 2 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: 700, overflowWrap: "anywhere" }}>
                      Posted: “{success.title}”
                    </p>
                    <p style={{ margin: "6px 0 12px", fontSize: 15 }}>
                      It is on the board with 0 votes, under your name. Others can vote on it now.
                    </p>
                    <button type="button" style={linkBtn} onClick={() => navigate("board")}>
                      See it on the board <ArrowRight aria-hidden="true" className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {refused && limited && (
                <div
                  role="alert"
                  style={{
                    border: `1px solid ${A}`,
                    borderRadius: 22,
                    padding: 16,
                    display: "flex",
                    gap: 12,
                    alignItems: "flex-start",
                  }}
                >
                  <Clock
                    aria-hidden="true"
                    className="w-5 h-5 shrink-0"
                    style={{ marginTop: 2, color: A }}
                  />
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, color: A }}>
                      That is a lot of ideas, quickly. Try again in{" "}
                      <span style={{ fontVariantNumeric: "tabular-nums" }}>{retrySecs}</span>{" "}
                      {retrySecs === 1 ? "second" : "seconds"}.
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: 15 }}>
                      The board allows {RATE_LIMIT} new ideas a minute per person. Nothing was
                      posted, and your words are still below.
                    </p>
                  </div>
                </div>
              )}

              {windowPassed && !limited && (
                <div
                  role="status"
                  style={{
                    border: line,
                    borderRadius: 22,
                    padding: 12,
                    display: "flex",
                    gap: 12,
                    alignItems: "center",
                    fontSize: 15,
                  }}
                >
                  <CheckCircle aria-hidden="true" className="w-4 h-4 shrink-0" />
                  <span>The wait is over. You can post again.</span>
                </div>
              )}

              {serverError && (
                <div
                  role="alert"
                  style={{
                    border: `1px solid ${A}`,
                    borderRadius: 22,
                    padding: 16,
                    display: "flex",
                    gap: 12,
                    alignItems: "flex-start",
                  }}
                >
                  <AlertCircle
                    aria-hidden="true"
                    className="w-5 h-5 shrink-0"
                    style={{ marginTop: 2, color: A }}
                  />
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, color: A }}>
                      The board did not answer, so your idea was not posted.
                    </p>
                    <p style={{ margin: "6px 0 0", fontSize: 15 }}>
                      Your title and description are still here. Check your connection and press
                      Post idea again.
                    </p>
                  </div>
                </div>
              )}

              {/* Title */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: 12,
                    marginBottom: 6,
                  }}
                >
                  <Label htmlFor="pi-title" style={labelStyle}>
                    Title
                  </Label>
                  {counter(titleLen, TITLE_MAX, "pi-title-count")}
                </div>
                <Input
                  id="pi-title"
                  name="title"
                  type="text"
                  className="pi-field"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Dark mode for the weekly digest"
                  aria-invalid={titleError ? "true" : "false"}
                  aria-describedby={`pi-title-count${titleError ? " pi-title-error" : ""}`}
                  autoComplete="off"
                  style={fieldStyle(!!titleError)}
                />
                {titleError && errLine("pi-title-error", titleError)}
              </div>

              {/* Description */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: 12,
                    marginBottom: 6,
                  }}
                >
                  <Label htmlFor="pi-desc" style={labelStyle}>
                    Short description
                  </Label>
                  {counter(descLen, DESC_MAX, "pi-desc-count")}
                </div>
                <Textarea
                  id="pi-desc"
                  name="description"
                  rows={5}
                  className="pi-field"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="What would change, and who would it help?"
                  aria-invalid={descError ? "true" : "false"}
                  aria-describedby={`pi-desc-count${descError ? " pi-desc-error" : ""}`}
                  style={{ ...fieldStyle(!!descError), resize: "vertical" }}
                />
                {descError && errLine("pi-desc-error", descError)}
              </div>

              {/* Live preview: signature ballot-slip */}
              <div>
                <p
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    margin: "0 0 6px",
                    letterSpacing: "0.04em",
                    textTransform: "uppercase",
                  }}
                >
                  How it will look on the board
                </p>
                <div
                  aria-label="Preview of your idea"
                  role="group"
                  style={{
                    display: "flex",
                    gap: 16,
                    border: `1px dashed ${P}`,
                    borderRadius: 28,
                    padding: 18,
                    opacity: hasTitle || hasDesc ? 1 : 0.75,
                    transition: `opacity 450ms ${EASE}`,
                  }}
                >
                  <div
                    style={{
                      flex: "0 0 64px",
                      height: 64,
                      borderRadius: 20,
                      border: `1px solid ${P}`,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: brand.fontHeading,
                        fontSize: 21,
                        fontWeight: 800,
                        lineHeight: 1,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      0
                    </span>
                    <span style={{ fontSize: 13 }}>votes</span>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p
                      style={{
                        fontFamily: brand.fontHeading,
                        fontSize: 21,
                        fontWeight: 700,
                        lineHeight: 1.2,
                        margin: 0,
                        fontStyle: hasTitle ? "normal" : "italic",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {previewTitle}
                    </p>
                    <p
                      style={{
                        fontSize: 16,
                        margin: "6px 0 0",
                        fontStyle: hasDesc ? "normal" : "italic",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {previewDesc}
                    </p>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16 }}>
                  <Button
                    type="submit"
                    className="pi-btn pi-primary"
                    style={primaryBtn}
                    disabled={submitting}
                    aria-busy={submitting ? "true" : "false"}
                  >
                    {submitting ? (
                      <>
                        <span className="pi-spin" aria-hidden="true" /> Posting…
                      </>
                    ) : (
                      <>
                        <Plus aria-hidden="true" className="w-4 h-4" /> Post idea
                      </>
                    )}
                  </Button>
                  <button type="button" style={linkBtn} onClick={() => navigate("board")}>
                    <ArrowLeft aria-hidden="true" className="w-4 h-4" /> Back to the board
                  </button>
                </div>
                <p style={{ fontSize: 15, margin: 0 }}>
                  Posted ideas are permanent: there is no edit or delete. Title up to {TITLE_MAX}{" "}
                  characters, description up to {DESC_MAX}.
                </p>
                {active.length > 0 && (
                  <p
                    style={{
                      fontSize: 13,
                      margin: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <Clock aria-hidden="true" className="w-4 h-4" />
                    {active.length} of {RATE_LIMIT} posts used this minute
                    {limited ? ` · next one in ${retrySecs}s` : ""}
                  </p>
                )}
              </div>
            </form>
          )}

          {/* Posted this session */}
          <section
            aria-labelledby="pi-posted-h"
            style={{ display: "flex", flexDirection: "column", gap: 16 }}
          >
            <h2
              id="pi-posted-h"
              style={{ fontFamily: brand.fontHeading, fontSize: 21, fontWeight: 700, margin: 0 }}
            >
              Posted this visit{" "}
              <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 500, fontSize: 16 }}>
                ({posted.length})
              </span>
            </h2>
            {posted.length === 0 ? (
              <div style={{ border: `1px dashed ${P}`, borderRadius: 28, padding: 24 }}>
                <p
                  style={{
                    fontFamily: brand.fontHeading,
                    fontSize: 21,
                    fontWeight: 700,
                    margin: "0 0 6px",
                  }}
                >
                  Nothing posted yet
                </p>
                <p style={{ fontSize: 16, margin: 0 }}>
                  Ideas you post on this visit land here first, then take their place on the board
                  by vote count.
                </p>
              </div>
            ) : (
              <ul
                style={{
                  listStyle: "none",
                  margin: 0,
                  padding: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                {posted.map((idea, i) => (
                  <li key={idea.id}>{ideaCard(idea, idea.id, i === 0)}</li>
                ))}
              </ul>
            )}
          </section>
        </main>

        <footer
          style={{
            borderTop: line,
            paddingTop: 18,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <nav aria-label="Related pages" style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
            <button type="button" style={linkBtn} onClick={() => navigate("board")}>
              Idea board
            </button>
            <button type="button" style={linkBtn} onClick={() => navigate("how-it-works")}>
              How it works
            </button>
          </nav>

          <fieldset style={{ border: line, borderRadius: 22, padding: 12, margin: 0 }}>
            <legend style={{ fontSize: 13, fontWeight: 700, padding: "0 6px" }}>
              Prototype view: preview this screen as
            </legend>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              {viewOptions.map((o) => {
                const on = view === o.key;
                return (
                  <button
                    key={o.key}
                    type="button"
                    aria-pressed={on}
                    className="pi-btn"
                    onClick={() => {
                      setView(o.key);
                      setServerError(false);
                    }}
                    style={{
                      borderRadius: 9999,
                      minHeight: 44,
                      padding: "6px 18px",
                      fontFamily: brand.fontBody,
                      fontSize: 15,
                      fontWeight: 600,
                      cursor: "pointer",
                      border: `1px solid ${P}`,
                      backgroundColor: on ? P : "transparent",
                      color: on ? BG : P,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    {on && <Check aria-hidden="true" className="w-4 h-4" />}
                    {o.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <p style={{ fontSize: 13, margin: 0 }}>
            Voting idea V1 · Version 1: no password reset, no edits, no deletes.
          </p>
        </footer>
      </div>
    </div>
  );
}
