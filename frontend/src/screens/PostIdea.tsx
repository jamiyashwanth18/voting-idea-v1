// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.

import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { clearSessionToken, getSessionToken, subscribeSession } from "@/lib/api";

const { Button, Input, Textarea, Label } = UI;

const { Plus, User, ArrowLeft, ArrowRight, AlertCircle, CheckCircle } = Icons;

const TITLE_MAX = 100;
const DESC_MAX = 500;

const EASE = "cubic-bezier(0.6, 0, 0.2, 1)";

export default function Screen() {
  const navigate = useNavigate();
  const [loggedIn, setLoggedIn] = React.useState(() => getSessionToken() !== null);
  const [title, setTitle] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [attempted, setAttempted] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [success, setSuccess] = React.useState(null);
  const [formError, setFormError] = React.useState(null);
  const mounted = React.useRef(true);

  const P = brand.primaryColor;
  const A = brand.accentColor;
  const BG = brand.backgroundColor;
  const tint = (n) => `color-mix(in srgb, ${P} ${n}%, transparent)`;
  const line = `1px solid ${tint(30)}`;

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // The session token is the truth: a log out or an expired session prompts to log in.
  React.useEffect(() => subscribeSession(() => setLoggedIn(getSessionToken() !== null)), []);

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

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setAttempted(true);
    setSuccess(null);
    setFormError(null);

    if (getSessionToken() === null) {
      setLoggedIn(false);
      return;
    }
    if (titleBlank || titleLen > TITLE_MAX) {
      focusId("pi-title");
      return;
    }
    if (descBlank || descLen > DESC_MAX) {
      focusId("pi-desc");
      return;
    }

    setSubmitting(true);
    let result;
    try {
      result = await api.POST("/ideas", {
        body: { title: title.trim(), description: desc.trim() },
      });
    } catch {
      result = null;
    }
    if (!mounted.current) return;
    setSubmitting(false);

    if (result && result.data) {
      setSuccess({ id: result.data.id, title: result.data.title });
      setTitle("");
      setDesc("");
      setAttempted(false);
      return;
    }

    const status = result && result.response ? result.response.status : 0;
    if (status === 401) {
      clearSessionToken();
      setLoggedIn(false);
    } else if (status === 429) {
      setFormError({
        title: "That is a lot of ideas, quickly. Try again in a moment.",
        body: "Nothing was posted, and your words are still below.",
      });
    } else if (status === 422) {
      setFormError({
        title: "The board did not accept your idea.",
        body:
          (result.error && result.error.message) ||
          "Enter a title of 1 to 100 characters and a description of 1 to 500 characters.",
      });
    } else {
      setFormError({
        title: "The board did not answer, so your idea was not posted.",
        body: "Your title and description are still here. Check your connection and press Post idea again.",
      });
    }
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

  const hasDraft = title.trim().length > 0 || desc.trim().length > 0;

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
        @keyframes pi-enter { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) {
          .pi-btn, .pi-field { transition: none; }
          .pi-enter { animation: none; }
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
          {!loggedIn ? (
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
                {hasDraft ? " Your draft is kept and will be here when you come back." : ""}
              </p>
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
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 15 }}
                >
                  <User aria-hidden="true" className="w-4 h-4" />
                  <span>Posting as your account</span>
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

              {formError && (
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
                    <p style={{ margin: 0, fontWeight: 700, color: A }}>{formError.title}</p>
                    <p style={{ margin: "6px 0 0", fontSize: 15 }}>{formError.body}</p>
                  </div>
                </div>
              )}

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
                      "Posting…"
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
              </div>
            </form>
          )}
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
          <p style={{ fontSize: 13, margin: 0 }}>
            Voting idea V1 · Version 1: no password reset, no edits, no deletes.
          </p>
        </footer>
      </div>
    </div>
  );
}
