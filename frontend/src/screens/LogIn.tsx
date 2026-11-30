// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";
import { useLocation } from "react-router-dom";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

const { Check } = Icons;

const PENDING_IDEA = {
  title: "Weekly email digest of the five top-voted ideas",
  votes: 38,
  posted: "3 days ago",
};

const MAX_ATTEMPTS = 5;
const LOCK_SECONDS = 45;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function formatClock(total) {
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, "0");
  return m + ":" + s;
}

export default function Screen() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPw, setShowPw] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState({});
  const [formError, setFormError] = React.useState(null);
  const [failures, setFailures] = React.useState(0);
  const [lockRemaining, setLockRemaining] = React.useState(0);
  const [status, setStatus] = React.useState("idle");
  const [pending, setPending] = React.useState(true);
  const [pendingAtLogin, setPendingAtLogin] = React.useState(false);

  const emailRef = React.useRef(null);
  const passwordRef = React.useRef(null);
  const alertRef = React.useRef(null);
  const headingRef = React.useRef(null);
  const mounted = React.useRef(true);
  const [loggedInEmail, setLoggedInEmail] = React.useState("");

  const EASE = "cubic-bezier(0.6, 0, 0.2, 1)";
  const fg = brand.primaryColor;
  const bg = brand.backgroundColor;
  const accent = brand.accentColor;
  const soft = "color-mix(in srgb, " + fg + " 82%, " + bg + ")";
  const line = "color-mix(in srgb, " + fg + " 60%, " + bg + ")";
  const hairline = "color-mix(in srgb, " + fg + " 28%, " + bg + ")";

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Rate-limit window counts down, then the client may try again (AC-034).
  React.useEffect(() => {
    if (lockRemaining <= 0) return undefined;
    const t = setTimeout(() => {
      setLockRemaining((n) => {
        if (n <= 1) {
          setFailures(0);
          return 0;
        }
        return n - 1;
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [lockRemaining]);

  React.useEffect(() => {
    if (status === "success" && headingRef.current) headingRef.current.focus();
  }, [status]);

  const locked = lockRemaining > 0;
  const submitting = status === "submitting";

  async function handleSubmit(e) {
    e.preventDefault();
    if (locked || submitting) return;

    const errs = {};
    const trimmed = email.trim();
    if (!trimmed) errs.email = "Enter the email address you signed up with.";
    else if (!EMAIL_PATTERN.test(trimmed))
      errs.email = "That doesn't look like an email address. Check for a missing @ or domain.";
    if (!password) errs.password = "Enter your password.";
    setFieldErrors(errs);
    setFormError(null);
    if (errs.email) {
      if (emailRef.current) emailRef.current.focus();
      return;
    }
    if (errs.password) {
      if (passwordRef.current) passwordRef.current.focus();
      return;
    }

    setStatus("submitting");
    let result;
    try {
      result = await api.POST("/auth/login", { body: { email: trimmed, password } });
    } catch {
      result = null;
    }
    if (!mounted.current) return;
    if (result && result.data) {
      setSessionToken(result.data.token);
      if (location.state && location.state.fromVote) {
        navigate("board");
        return;
      }
      setLoggedInEmail(result.data.user.email);
      setPassword("");
      setPendingAtLogin(pending);
      setStatus("success");
      setFailures(0);
      return;
    }
    setStatus("idle");
    setPassword("");
    const code = result && result.response ? result.response.status : 0;
    if (code === 429) {
      setLockRemaining(LOCK_SECONDS);
      setFormError(null);
      return;
    }
    if (code === 401) {
      // One message for a wrong password and an unknown email: it never says which.
      const next = failures + 1;
      setFailures(next);
      if (next >= MAX_ATTEMPTS) {
        setLockRemaining(LOCK_SECONDS);
        setFormError(null);
        return;
      }
      setFormError("That email and password don't match an account. Check both and try again.");
    } else {
      setFormError("We couldn't log you in. Check your connection and try again.");
    }
    setTimeout(() => alertRef.current && alertRef.current.focus(), 0);
  }

  const attemptsLeft = MAX_ATTEMPTS - failures;

  const css = `
    .vi-rise { animation: viRise 450ms ${EASE} both; }
    .vi-bar { transform-origin: bottom; animation: viBar 450ms ${EASE} both; }
    .vi-slash { animation: viFade 400ms ${EASE} 450ms both; }
    @keyframes viRise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
    @keyframes viBar { from { transform: scaleY(0); } to { transform: scaleY(1); } }
    @keyframes viFade { from { opacity: 0; } to { opacity: 1; } }
    .vi-ctl { transition: background-color 450ms ${EASE}, color 450ms ${EASE}, border-color 450ms ${EASE}, opacity 400ms ${EASE}; }
    .vi-primary:hover:not(:disabled) { background-color: ${accent}; }
    .vi-pill:hover { background-color: ${fg}; color: ${bg}; }
    .vi-link:hover { color: ${accent}; }
    .vi-input:hover:not(:disabled) { border-color: ${fg}; }
    .vi-input:focus { border-color: ${fg}; }
    .vi-root a:focus-visible, .vi-root button:focus-visible, .vi-root input:focus-visible, .vi-root [tabindex]:focus-visible {
      outline: 3px solid ${accent}; outline-offset: 3px;
    }
    .vi-root [tabindex="-1"]:focus { outline: none; }
    @media (prefers-reduced-motion: reduce) {
      .vi-rise, .vi-bar, .vi-slash { animation: none; }
      .vi-ctl { transition: none; }
    }
  `;

  const labelStyle = { fontSize: 15, fontWeight: 600, color: fg };
  const inputBase = {
    width: "100%",
    fontSize: 17,
    padding: "16px 18px",
    borderRadius: 28,
    border: "1px solid " + line,
    backgroundColor: "transparent",
    color: fg,
    fontFamily: brand.fontBody,
  };
  const linkBtn = {
    fontSize: 16,
    color: fg,
    textDecoration: "underline",
    textUnderlineOffset: 4,
    minHeight: 44,
    display: "inline-flex",
    alignItems: "center",
    textAlign: "left",
  };

  return (
    <div
      className="vi-root min-h-screen w-full"
      style={{
        backgroundColor: bg,
        color: fg,
        fontFamily: brand.fontBody,
        fontSize: 17,
        lineHeight: 1.5,
      }}
    >
      <style>{css}</style>

      {/* Top bar */}
      <header style={{ borderBottom: "1px solid " + hairline }}>
        <div className="mx-auto flex w-full max-w-[640px] items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => navigate("board")}
            className="vi-link vi-ctl inline-flex items-center gap-3"
            style={{
              fontFamily: brand.fontHeading,
              fontSize: 21,
              fontWeight: 700,
              color: fg,
              minHeight: 44,
            }}
            aria-label="Voting idea V1, go to the idea board"
          >
            <span
              aria-hidden="true"
              className="inline-flex items-end gap-[6px]"
              style={{ height: 24 }}
            >
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  style={{
                    width: 4,
                    height: 24,
                    borderRadius: 999,
                    backgroundColor: accent,
                    display: "block",
                  }}
                />
              ))}
            </span>
            Voting idea V1
          </button>
          <nav aria-label="Other pages" className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("board")}
              className="vi-link vi-ctl"
              style={{ fontSize: 16, color: fg, minHeight: 44, padding: "0 6px" }}
            >
              Idea board
            </button>
            <button
              type="button"
              onClick={() => navigate("sign-up")}
              className="vi-pill vi-ctl"
              style={{
                fontSize: 16,
                fontWeight: 600,
                border: "1px solid " + fg,
                borderRadius: 999,
                padding: "0 18px",
                minHeight: 44,
                color: fg,
              }}
            >
              Sign up
            </button>
          </nav>
        </div>
      </header>

      {/* Hero band */}
      <section style={{ borderBottom: "1px solid " + hairline }}>
        <div
          className="mx-auto w-full max-w-[640px] px-4"
          style={{ paddingTop: 28, paddingBottom: 28 }}
        >
          <div
            className="relative mb-6 inline-flex items-end gap-3"
            aria-hidden="true"
            style={{ height: 44 }}
          >
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className="vi-bar"
                style={{
                  width: 6,
                  height: 44,
                  borderRadius: 999,
                  backgroundColor: accent,
                  display: "block",
                  animationDelay: i * 100 + "ms",
                }}
              />
            ))}
            <span
              className="vi-slash"
              style={{
                position: "absolute",
                left: -6,
                right: -6,
                top: "50%",
                height: 6,
                borderRadius: 999,
                backgroundColor: fg,
                transform: "translateY(-50%) rotate(-18deg)",
              }}
            />
          </div>
          <h1
            ref={headingRef}
            tabIndex={-1}
            style={{
              fontFamily: brand.fontHeading,
              fontSize: 63,
              lineHeight: 1,
              fontWeight: 800,
              color: fg,
              letterSpacing: "-0.02em",
            }}
          >
            {status === "success" ? "You're in." : "Log in."}
          </h1>
          <p style={{ fontSize: 21, marginTop: 16, color: soft, lineHeight: 1.4 }}>
            {status === "success"
              ? "Your session is open. Posting and voting are unlocked."
              : "Your ideas and your votes are right where you left them."}
          </p>
        </div>
      </section>

      <main
        className="mx-auto w-full max-w-[640px] px-4"
        style={{ paddingTop: 28, paddingBottom: 28 }}
      >
        {/* Pending vote prompt (US-012) */}
        {pending && status !== "success" && (
          <section
            aria-labelledby="pending-title"
            className="vi-rise"
            style={{
              border: "1px solid " + accent,
              borderRadius: 28,
              padding: 24,
              marginBottom: 24,
            }}
          >
            <div className="flex items-start gap-3">
              <span aria-hidden="true" style={{ color: accent, marginTop: 2, flexShrink: 0 }}>
                <Icons.AlertCircle className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id="pending-title"
                  style={{
                    fontFamily: brand.fontHeading,
                    fontSize: 21,
                    fontWeight: 700,
                    lineHeight: 1.2,
                  }}
                >
                  Log in to count your vote
                </h2>
                <p style={{ fontSize: 16, marginTop: 6, color: soft }}>
                  You tried to upvote this idea. No vote was recorded yet. Log in and you'll land
                  back on the board, ready to vote.
                </p>
                <div
                  className="flex items-center justify-between gap-3"
                  style={{
                    border: "1px solid " + hairline,
                    borderRadius: 18,
                    padding: "12px 16px",
                    marginTop: 16,
                  }}
                >
                  <div className="min-w-0">
                    <p style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.3 }}>
                      {PENDING_IDEA.title}
                    </p>
                    <p style={{ fontSize: 13, color: soft, marginTop: 6 }}>
                      Posted {PENDING_IDEA.posted}
                    </p>
                  </div>
                  <p
                    style={{
                      fontVariantNumeric: "tabular-nums",
                      fontSize: 15,
                      fontWeight: 700,
                      border: "1px solid " + fg,
                      borderRadius: 999,
                      padding: "6px 12px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {PENDING_IDEA.votes} votes
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPending(false)}
                  className="vi-link vi-ctl"
                  style={{ ...linkBtn, fontSize: 15, marginTop: 6 }}
                >
                  Just log in, I'm not voting
                </button>
              </div>
            </div>
          </section>
        )}

        {status === "success" ? (
          <section
            aria-labelledby="success-title"
            className="vi-rise"
            style={{ border: "1px solid " + fg, borderRadius: 28, padding: 28 }}
          >
            <div role="status" className="flex items-start gap-3">
              <span aria-hidden="true" style={{ color: fg, marginTop: 2, flexShrink: 0 }}>
                <Icons.CheckCircle className="h-5 w-5" />
              </span>
              <div>
                <h2
                  id="success-title"
                  style={{
                    fontFamily: brand.fontHeading,
                    fontSize: 21,
                    fontWeight: 700,
                    lineHeight: 1.2,
                  }}
                >
                  Logged in as {loggedInEmail}
                </h2>
                <p style={{ fontSize: 17, marginTop: 6, color: soft }}>
                  {pendingAtLogin
                    ? "Back on the board you can upvote “" +
                      PENDING_IDEA.title +
                      "”. One vote per idea, and it's permanent."
                    : "Head back to the board to vote, or post an idea of your own."}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row" style={{ marginTop: 24 }}>
              <button
                type="button"
                onClick={() => navigate("board")}
                className="vi-primary vi-ctl inline-flex items-center justify-center gap-3"
                style={{
                  backgroundColor: fg,
                  color: bg,
                  fontSize: 16,
                  fontWeight: 600,
                  borderRadius: 999,
                  padding: "0 28px",
                  minHeight: 52,
                }}
              >
                Back to the board
                <Icons.ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate("post-idea")}
                className="vi-pill vi-ctl inline-flex items-center justify-center"
                style={{
                  border: "1px solid " + fg,
                  color: fg,
                  fontSize: 16,
                  fontWeight: 600,
                  borderRadius: 999,
                  padding: "0 28px",
                  minHeight: 52,
                }}
              >
                Post an idea
              </button>
            </div>
          </section>
        ) : (
          <section
            aria-labelledby="form-title"
            className="vi-rise"
            style={{ border: "1px solid " + fg, borderRadius: 28, padding: 28 }}
          >
            <h2
              id="form-title"
              style={{
                fontFamily: brand.fontHeading,
                fontSize: 21,
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              Email and password
            </h2>

            {locked && (
              <div
                role="alert"
                className="flex items-start gap-3"
                style={{
                  border: "1px solid " + accent,
                  borderRadius: 18,
                  padding: "12px 16px",
                  marginTop: 16,
                }}
              >
                <span aria-hidden="true" style={{ color: accent, marginTop: 2, flexShrink: 0 }}>
                  <Icons.Clock className="h-5 w-5" />
                </span>
                <div>
                  <p style={{ fontSize: 16, fontWeight: 600 }}>
                    Too many log-in attempts. Take a short break.
                  </p>
                  <p style={{ fontSize: 15, color: soft, marginTop: 6 }}>
                    You can try again in{" "}
                    <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 700 }}>
                      {formatClock(lockRemaining)}
                    </span>
                    . Your email is still filled in below.
                  </p>
                </div>
              </div>
            )}

            {formError && !locked && (
              <div
                ref={alertRef}
                tabIndex={-1}
                role="alert"
                className="vi-rise flex items-start gap-3"
                style={{
                  border: "1px solid " + accent,
                  borderRadius: 18,
                  padding: "12px 16px",
                  marginTop: 16,
                }}
              >
                <span aria-hidden="true" style={{ color: accent, marginTop: 2, flexShrink: 0 }}>
                  <Icons.AlertCircle className="h-5 w-5" />
                </span>
                <div>
                  <p style={{ fontSize: 16, fontWeight: 600 }}>{formError}</p>
                  {attemptsLeft <= 2 && (
                    <p style={{ fontSize: 13, color: soft, marginTop: 6 }}>
                      {attemptsLeft} {attemptsLeft === 1 ? "try" : "tries"} left before a short
                      pause.
                    </p>
                  )}
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              aria-busy={submitting}
              style={{ marginTop: 24 }}
            >
              <div className="flex flex-col" style={{ gap: 6 }}>
                <label htmlFor="login-email" style={labelStyle}>
                  Email address
                </label>
                <input
                  id="login-email"
                  ref={emailRef}
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={fieldErrors.email ? "true" : undefined}
                  aria-describedby={fieldErrors.email ? "login-email-err" : undefined}
                  className="vi-input vi-ctl"
                  style={{ ...inputBase, borderColor: fieldErrors.email ? accent : line }}
                />
                {fieldErrors.email && (
                  <p
                    id="login-email-err"
                    className="flex items-start gap-2"
                    style={{ fontSize: 15, color: accent, fontWeight: 600 }}
                  >
                    <Icons.AlertCircle className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div className="flex flex-col" style={{ gap: 6, marginTop: 18 }}>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="login-password" style={labelStyle}>
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-pressed={showPw}
                    className="vi-link vi-ctl"
                    style={{
                      fontSize: 13,
                      textDecoration: "underline",
                      textUnderlineOffset: 4,
                      color: fg,
                      minHeight: 44,
                      padding: "0 6px",
                    }}
                  >
                    {showPw ? "Hide password" : "Show password"}
                  </button>
                </div>
                <input
                  id="login-password"
                  ref={passwordRef}
                  type={showPw ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={fieldErrors.password ? "true" : undefined}
                  aria-describedby={
                    "login-password-hint" + (fieldErrors.password ? " login-password-err" : "")
                  }
                  className="vi-input vi-ctl"
                  style={{
                    ...inputBase,
                    borderColor: fieldErrors.password ? accent : line,
                    marginTop: -6,
                  }}
                />
                {fieldErrors.password && (
                  <p
                    id="login-password-err"
                    className="flex items-start gap-2"
                    style={{ fontSize: 15, color: accent, fontWeight: 600 }}
                  >
                    <Icons.AlertCircle className="mt-[2px] h-4 w-4 shrink-0" aria-hidden="true" />
                    {fieldErrors.password}
                  </p>
                )}
                <p id="login-password-hint" style={{ fontSize: 13, color: soft }}>
                  Passwords are stored hashed. Nobody, including us, can read yours.
                </p>
              </div>

              <button
                type="submit"
                disabled={locked || submitting}
                className="vi-primary vi-ctl inline-flex w-full items-center justify-center gap-3"
                style={{
                  backgroundColor: fg,
                  color: bg,
                  fontSize: 16,
                  fontWeight: 600,
                  borderRadius: 999,
                  padding: "0 28px",
                  minHeight: 56,
                  marginTop: 24,
                  opacity: locked || submitting ? 0.6 : 1,
                  cursor: locked || submitting ? "not-allowed" : "pointer",
                }}
              >
                {submitting ? (
                  "Checking your details…"
                ) : locked ? (
                  <>
                    Try again in{" "}
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      {formatClock(lockRemaining)}
                    </span>
                  </>
                ) : (
                  <>
                    {pending ? "Log in and return to the board" : "Log in"}
                    <Icons.ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer style={{ borderTop: "1px solid " + hairline }}>
        <div
          className="mx-auto w-full max-w-[640px] px-4"
          style={{ paddingTop: 28, paddingBottom: 28 }}
        >
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h2
                style={{
                  fontFamily: brand.fontHeading,
                  fontSize: 21,
                  fontWeight: 700,
                  lineHeight: 1.2,
                }}
              >
                New here?
              </h2>
              <ul className="mt-3 flex flex-col">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate("sign-up")}
                    className="vi-link vi-ctl"
                    style={linkBtn}
                  >
                    Create an account
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate("board")}
                    className="vi-link vi-ctl"
                    style={linkBtn}
                  >
                    Browse the board without one
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate("how-it-works")}
                    className="vi-link vi-ctl"
                    style={linkBtn}
                  >
                    How it works
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h2
                style={{
                  fontFamily: brand.fontHeading,
                  fontSize: 21,
                  fontWeight: 700,
                  lineHeight: 1.2,
                }}
              >
                Good to know
              </h2>
              <ul className="mt-3 flex flex-col gap-3" style={{ fontSize: 15, color: soft }}>
                <li>
                  There is no password reset in this version, so keep your password somewhere safe.
                </li>
                <li>
                  Sessions expire. If yours has, you'll log in again before posting or voting.
                </li>
                <li>Other members' email addresses are never shown anywhere on the board.</li>
              </ul>
            </div>
          </div>
          <p style={{ fontSize: 13, color: soft, marginTop: 28 }}>
            Voting idea V1 · Log-in attempts are rate limited to keep the board fair.
          </p>
        </div>
      </footer>
    </div>
  );
}
