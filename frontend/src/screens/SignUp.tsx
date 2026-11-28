// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Button, Input, Label } = UI;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Check } = Icons;

const LIMIT_WINDOW_SECONDS = 60;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const BOARD_PREVIEW = [
  { id: 1, title: "A weekly digest of the top ten ideas", votes: 214, posted: "Posted 19 Nov" },
  {
    id: 2,
    title: "Keyboard shortcuts for voting and posting",
    votes: 187,
    posted: "Posted 22 Nov",
  },
  {
    id: 3,
    title: "Show how many ideas I have backed this month",
    votes: 143,
    posted: "Posted 25 Nov",
  },
];

const EASE = "cubic-bezier(0.6, 0, 0.2, 1)";

function validate(email, password) {
  const errors = {};
  const e = email.trim();
  if (!e) {
    errors.email = "Enter your email address.";
  } else if (e.length > 254 || !EMAIL_PATTERN.test(e)) {
    errors.email =
      "That doesn't look like an email address. Check for a missing @ or domain, like name@example.com.";
  }
  if (!password) {
    errors.password = "Choose a password.";
  } else if (password.length < MIN_PASSWORD) {
    errors.password =
      "Your password is " +
      password.length +
      " character" +
      (password.length === 1 ? "" : "s") +
      " long. Use at least " +
      MIN_PASSWORD +
      ".";
  } else if (password.length > MAX_PASSWORD) {
    errors.password = "Your password is too long. Use at most " + MAX_PASSWORD + " characters.";
  }
  return errors;
}

export default function Screen() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [errors, setErrors] = React.useState({});
  const [submitted, setSubmitted] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [created, setCreated] = React.useState(null);
  const [formError, setFormError] = React.useState("");
  const [locked, setLocked] = React.useState(false);
  const [lockLeft, setLockLeft] = React.useState(0);

  const emailRef = React.useRef(null);
  const passRef = React.useRef(null);
  const successRef = React.useRef(null);
  const mounted = React.useRef(true);

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  React.useEffect(() => {
    if (!locked) return undefined;
    if (lockLeft <= 0) {
      setLocked(false);
      return undefined;
    }
    const t = setTimeout(() => setLockLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [locked, lockLeft]);

  React.useEffect(() => {
    if (created && successRef.current) successRef.current.focus();
  }, [created]);

  const passwordMet = password.length >= MIN_PASSWORD;

  const onEmailChange = (v) => {
    setEmail(v);
    if (submitted && errors.email) {
      const next = validate(v, password);
      setErrors((prev) => {
        const copy = { ...prev };
        if (next.email) copy.email = next.email;
        else delete copy.email;
        return copy;
      });
    }
  };
  const onPasswordChange = (v) => {
    setPassword(v);
    if (submitted && errors.password) {
      const next = validate(email, v);
      setErrors((prev) => {
        const copy = { ...prev };
        if (next.password) copy.password = next.password;
        else delete copy.password;
        return copy;
      });
    }
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (loading || locked) return;
    setSubmitted(true);
    setFormError("");
    const found = validate(email, password);
    setErrors(found);
    if (found.email) {
      if (emailRef.current) emailRef.current.focus();
      return;
    }
    if (found.password) {
      if (passRef.current) passRef.current.focus();
      return;
    }
    setLoading(true);
    let result;
    try {
      result = await api.POST("/auth/signup", { body: { email: email.trim(), password } });
    } catch {
      result = null;
    }
    if (!mounted.current) return;
    setLoading(false);
    if (result && result.data) {
      setSessionToken(result.data.token);
      setCreated(result.data.user.email);
      setPassword("");
      return;
    }
    const status = result && result.response ? result.response.status : 0;
    if (status === 409) {
      setErrors({ email: "in-use" });
      if (emailRef.current) emailRef.current.focus();
    } else if (status === 429) {
      setLocked(true);
      setLockLeft(LIMIT_WINDOW_SECONDS);
    } else if (status === 422) {
      setFormError(
        (result.error && result.error.message) ||
          "Enter a valid email address and a password of at least 8 characters.",
      );
    } else {
      setFormError(
        "We couldn't create your account. Check your connection and try again. What you typed is still here.",
      );
    }
  };

  const errorCount = Object.keys(errors).length;

  const rootStyle = {
    "--brand-bg": brand.backgroundColor,
    "--brand-fg": brand.primaryColor,
    "--brand-fg-muted": "color-mix(in srgb, " + brand.primaryColor + " 80%, transparent)",
    "--brand-accent": brand.accentColor,
    "--hairline": "color-mix(in srgb, " + brand.primaryColor + " 28%, transparent)",
    "--field": "color-mix(in srgb, " + brand.primaryColor + " 6%, " + brand.backgroundColor + ")",
    backgroundColor: "var(--brand-bg)",
    color: "var(--brand-fg)",
    fontFamily: brand.fontBody,
    fontSize: 16,
    lineHeight: 1.5,
    minHeight: "100vh",
  };
  const headingFont = { fontFamily: brand.fontHeading, fontWeight: 800, letterSpacing: "-0.01em" };
  const shell = { maxWidth: 640, margin: "0 auto", paddingLeft: 18, paddingRight: 18 };

  const fieldStyle = (hasError) => ({
    width: "100%",
    minHeight: 56,
    borderRadius: 28,
    border:
      (hasError ? "2px" : "1px") +
      " solid " +
      (hasError ? "var(--brand-accent)" : "var(--brand-fg)"),
    backgroundColor: "var(--field)",
    color: "var(--brand-fg)",
    fontFamily: brand.fontBody,
    fontSize: 17,
    paddingLeft: 24,
    paddingRight: 24,
    transition: "border-color 450ms " + EASE + ", background-color 450ms " + EASE,
  });

  const labelStyle = {
    fontSize: 15,
    fontWeight: 600,
    display: "block",
    marginBottom: 6,
    marginLeft: 12,
  };
  const errStyle = {
    display: "flex",
    gap: 6,
    alignItems: "flex-start",
    marginTop: 6,
    marginLeft: 12,
    fontSize: 15,
    fontWeight: 600,
    color: "var(--brand-accent)",
  };

  const triangle = (
    <svg width="13" height="13" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M6 1.5 L11 10 H1 Z" fill="currentColor" />
    </svg>
  );

  return (
    <div className="vi-root" style={rootStyle}>
      <style>{`
        .vi-root *, .vi-root *::before, .vi-root *::after { box-sizing: border-box; }
        .vi-root :is(button, a, input):focus-visible { outline: 3px solid var(--brand-accent); outline-offset: 3px; }
        .vi-root input::placeholder { color: var(--brand-fg-muted); opacity: 1; }
        .vi-primary { transition: background-color 450ms ${EASE}, color 450ms ${EASE}, transform 400ms ${EASE}; }
        .vi-primary:hover:not(:disabled) { background-color: var(--brand-fg) !important; }
        .vi-primary:active:not(:disabled) { transform: scale(0.98); }
        .vi-primary:disabled { opacity: 0.72; cursor: not-allowed; }
        .vi-ghost { transition: background-color 450ms ${EASE}, color 450ms ${EASE}; }
        .vi-ghost:hover { background-color: var(--brand-fg) !important; color: var(--brand-bg) !important; }
        .vi-link { transition: color 450ms ${EASE}; }
        .vi-link:hover { color: var(--brand-accent); }
        .vi-root input:hover:not(:focus) { background-color: color-mix(in srgb, var(--brand-fg) 10%, var(--brand-bg)); }
        .vi-enter { animation: vi-rise 400ms ${EASE} both; }
        .vi-bar { transition: width 450ms ${EASE}; }
        @keyframes vi-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        @keyframes vi-spin { to { transform: rotate(360deg); } }
        .vi-spin { animation: vi-spin 1800ms linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .vi-root *, .vi-root *::before, .vi-root *::after { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Top bar */}
      <header style={{ borderBottom: "1px solid var(--hairline)" }}>
        <div
          style={{
            ...shell,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            paddingTop: 12,
            paddingBottom: 12,
          }}
        >
          <button
            type="button"
            onClick={() => navigate("board")}
            className="vi-link"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              minHeight: 44,
              background: "none",
              border: 0,
              padding: 0,
              cursor: "pointer",
              color: "inherit",
            }}
            aria-label="Voting idea V1, go to the idea board"
          >
            <span
              aria-hidden="true"
              style={{
                width: 36,
                height: 36,
                borderRadius: 9999,
                backgroundColor: "var(--brand-accent)",
                color: "var(--brand-bg)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {triangle}
            </span>
            <span style={{ ...headingFont, fontSize: 21 }}>Voting idea V1</span>
          </button>
          <nav
            aria-label="Primary"
            style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}
          >
            <button
              type="button"
              className="vi-link"
              onClick={() => navigate("board")}
              style={{
                minHeight: 44,
                padding: "0 12px",
                background: "none",
                border: 0,
                cursor: "pointer",
                color: "inherit",
                fontSize: 16,
                fontWeight: 500,
              }}
            >
              Idea board
            </button>
            <button
              type="button"
              className="vi-link"
              onClick={() => navigate("how-it-works")}
              style={{
                minHeight: 44,
                padding: "0 12px",
                background: "none",
                border: 0,
                cursor: "pointer",
                color: "inherit",
                fontSize: 16,
                fontWeight: 500,
              }}
            >
              How it works
            </button>
            <button
              type="button"
              className="vi-ghost"
              onClick={() => navigate("log-in")}
              style={{
                minHeight: 44,
                padding: "0 18px",
                borderRadius: 9999,
                border: "1px solid var(--brand-fg)",
                background: "transparent",
                color: "var(--brand-fg)",
                cursor: "pointer",
                fontSize: 16,
                fontWeight: 600,
              }}
            >
              Log in
            </button>
          </nav>
        </div>
      </header>

      <main style={{ ...shell, paddingTop: 28, paddingBottom: 28 }}>
        {/* Hero band */}
        <section aria-labelledby="signup-heading" style={{ paddingBottom: 28 }}>
          <p
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              margin: 0,
              marginBottom: 18,
              padding: "6px 16px",
              borderRadius: 9999,
              border: "1px solid var(--brand-fg)",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <span style={{ color: "var(--brand-accent)", display: "inline-flex" }}>{triangle}</span>
            One account. One vote per idea.
          </p>
          <h1
            id="signup-heading"
            style={{ ...headingFont, fontSize: 63, lineHeight: 1.02, margin: 0, marginBottom: 18 }}
          >
            Join the vote.
          </h1>
          <p style={{ fontSize: 17, margin: 0, maxWidth: 520, color: "var(--brand-fg-muted)" }}>
            Make an account with your email and a password. Then post ideas of your own and back the
            ones you want to see ranked first.
          </p>
        </section>

        {/* Form */}
        <section
          aria-labelledby="form-heading"
          style={{ border: "1px solid var(--brand-fg)", borderRadius: 28, padding: 28 }}
        >
          {created ? (
            <div className="vi-enter" role="status">
              <span
                aria-hidden="true"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 9999,
                  backgroundColor: "var(--brand-accent)",
                  color: "var(--brand-bg)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 18,
                }}
              >
                <Icons.CheckCircle width={24} height={24} aria-hidden="true" />
              </span>
              <h2
                id="form-heading"
                ref={successRef}
                tabIndex={-1}
                style={{
                  ...headingFont,
                  fontSize: 21,
                  margin: 0,
                  marginBottom: 6,
                  outline: "none",
                }}
              >
                Account created. You're logged in.
              </h2>
              <p
                style={{
                  margin: 0,
                  marginBottom: 24,
                  fontSize: 17,
                  color: "var(--brand-fg-muted)",
                  overflowWrap: "anywhere",
                }}
              >
                Signed in as <strong style={{ color: "var(--brand-fg)" }}>{created}</strong>. No
                email check needed. You can post and vote right now.
              </p>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <Button
                  type="button"
                  className="vi-primary"
                  onClick={() => navigate("post-idea")}
                  style={{
                    minHeight: 56,
                    padding: "0 28px",
                    borderRadius: 9999,
                    border: 0,
                    backgroundColor: "var(--brand-accent)",
                    color: "var(--brand-bg)",
                    fontSize: 17,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Post your first idea
                </Button>
                <Button
                  type="button"
                  className="vi-ghost"
                  onClick={() => navigate("board")}
                  style={{
                    minHeight: 56,
                    padding: "0 28px",
                    borderRadius: 9999,
                    border: "1px solid var(--brand-fg)",
                    backgroundColor: "transparent",
                    color: "var(--brand-fg)",
                    fontSize: 17,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Browse the idea board
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate aria-labelledby="form-heading">
              <h2
                id="form-heading"
                style={{ ...headingFont, fontSize: 21, margin: 0, marginBottom: 6 }}
              >
                Create your account
              </h2>
              <p
                style={{
                  margin: 0,
                  marginBottom: 24,
                  fontSize: 15,
                  color: "var(--brand-fg-muted)",
                }}
              >
                Takes under a minute. Everything below is required.
              </p>

              {locked && (
                <div
                  role="alert"
                  className="vi-enter"
                  style={{
                    border: "1px solid var(--brand-accent)",
                    borderRadius: 18,
                    padding: 16,
                    marginBottom: 24,
                    display: "flex",
                    gap: 12,
                  }}
                >
                  <Icons.Clock
                    width={22}
                    height={22}
                    aria-hidden="true"
                    style={{ flexShrink: 0, color: "var(--brand-accent)", marginTop: 2 }}
                  />
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: 17 }}>
                      Too many attempts. Try again in{" "}
                      <span style={{ fontVariantNumeric: "tabular-nums" }}>{lockLeft}</span>{" "}
                      seconds.
                    </p>
                    <p
                      style={{
                        margin: 0,
                        marginTop: 6,
                        fontSize: 15,
                        color: "var(--brand-fg-muted)",
                      }}
                    >
                      We pause sign-ups after too many tries in a minute to keep bots out. No
                      account was created, and what you typed is still here.
                    </p>
                  </div>
                </div>
              )}

              {!locked && formError && (
                <div
                  role="alert"
                  className="vi-enter"
                  style={{
                    border: "1px solid var(--brand-accent)",
                    borderRadius: 18,
                    padding: 16,
                    marginBottom: 24,
                    display: "flex",
                    gap: 12,
                    alignItems: "center",
                  }}
                >
                  <Icons.AlertCircle
                    width={22}
                    height={22}
                    aria-hidden="true"
                    style={{ flexShrink: 0, color: "var(--brand-accent)" }}
                  />
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>{formError}</p>
                </div>
              )}

              {!locked && submitted && errorCount > 0 && (
                <div
                  role="alert"
                  className="vi-enter"
                  style={{
                    border: "1px solid var(--brand-accent)",
                    borderRadius: 18,
                    padding: 16,
                    marginBottom: 24,
                    display: "flex",
                    gap: 12,
                    alignItems: "center",
                  }}
                >
                  <Icons.AlertCircle
                    width={22}
                    height={22}
                    aria-hidden="true"
                    style={{ flexShrink: 0, color: "var(--brand-accent)" }}
                  />
                  <p style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>
                    {errorCount === 1
                      ? "One thing to fix before we can create your account."
                      : errorCount + " things to fix before we can create your account."}
                  </p>
                </div>
              )}

              <div style={{ marginBottom: 24 }}>
                <Label htmlFor="signup-email" style={labelStyle}>
                  Email address
                </Label>
                <Input
                  id="signup-email"
                  ref={emailRef}
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => onEmailChange(e.target.value)}
                  aria-invalid={errors.email ? "true" : "false"}
                  aria-describedby={errors.email ? "signup-email-error" : undefined}
                  style={fieldStyle(!!errors.email)}
                />
                {errors.email && (
                  <p id="signup-email-error" className="vi-enter" style={errStyle}>
                    <Icons.AlertCircle
                      width={18}
                      height={18}
                      aria-hidden="true"
                      style={{ flexShrink: 0, marginTop: 2 }}
                    />
                    {errors.email === "in-use" ? (
                      <span>
                        This email is already in use. Emails match in any letter case.{" "}
                        <button
                          type="button"
                          className="vi-link"
                          onClick={() => navigate("log-in")}
                          style={{
                            background: "none",
                            border: 0,
                            padding: 0,
                            font: "inherit",
                            fontWeight: 700,
                            textDecoration: "underline",
                            color: "var(--brand-fg)",
                            cursor: "pointer",
                          }}
                        >
                          Log in instead
                        </button>
                      </span>
                    ) : (
                      <span>{errors.email}</span>
                    )}
                  </p>
                )}
              </div>

              <div style={{ marginBottom: 24 }}>
                <Label htmlFor="signup-password" style={labelStyle}>
                  Password
                </Label>
                <div style={{ position: "relative" }}>
                  <Input
                    id="signup-password"
                    ref={passRef}
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => onPasswordChange(e.target.value)}
                    aria-invalid={errors.password ? "true" : "false"}
                    aria-describedby={
                      "signup-password-rule" + (errors.password ? " signup-password-error" : "")
                    }
                    style={{ ...fieldStyle(!!errors.password), paddingRight: 96 }}
                  />
                  <button
                    type="button"
                    className="vi-ghost"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-pressed={showPassword}
                    aria-label="Show password"
                    style={{
                      position: "absolute",
                      right: 6,
                      top: 6,
                      height: 44,
                      minWidth: 44,
                      padding: "0 16px",
                      borderRadius: 9999,
                      border: "1px solid var(--hairline)",
                      background: "transparent",
                      color: "var(--brand-fg)",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {errors.password && (
                  <p id="signup-password-error" className="vi-enter" style={errStyle}>
                    <Icons.AlertCircle
                      width={18}
                      height={18}
                      aria-hidden="true"
                      style={{ flexShrink: 0, marginTop: 2 }}
                    />
                    <span>{errors.password}</span>
                  </p>
                )}
                <p
                  id="signup-password-rule"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    margin: 0,
                    marginTop: 12,
                    marginLeft: 12,
                    fontSize: 13,
                    fontWeight: 600,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {passwordMet ? (
                    <Icons.Check width={16} height={16} aria-hidden="true" />
                  ) : (
                    <span
                      aria-hidden="true"
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 9999,
                        border: "1px solid var(--brand-fg)",
                        display: "inline-block",
                        margin: "0 2px",
                      }}
                    />
                  )}
                  <span>
                    {passwordMet
                      ? "Long enough: " + password.length + " characters"
                      : "Use at least " +
                        MIN_PASSWORD +
                        " characters (" +
                        password.length +
                        " so far)"}
                  </span>
                </p>
              </div>

              <Button
                type="submit"
                className="vi-primary"
                disabled={loading || locked}
                style={{
                  width: "100%",
                  minHeight: 56,
                  borderRadius: 9999,
                  border: 0,
                  backgroundColor: "var(--brand-accent)",
                  color: "var(--brand-bg)",
                  fontSize: 17,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                }}
              >
                {loading && (
                  <svg
                    className="vi-spin"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                      stroke="currentColor"
                      strokeWidth="3"
                      opacity="0.3"
                    />
                    <path
                      d="M21 12a9 9 0 0 0-9-9"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                <span>
                  {loading
                    ? "Creating your account…"
                    : locked
                      ? "Try again in " + lockLeft + "s"
                      : "Create account"}
                </span>
              </Button>

              <div
                role="status"
                aria-live="polite"
                style={{
                  position: "absolute",
                  width: 1,
                  height: 1,
                  overflow: "hidden",
                  clip: "rect(0 0 0 0)",
                }}
              >
                {loading ? "Creating your account" : ""}
              </div>

              <p
                style={{
                  margin: 0,
                  marginTop: 18,
                  fontSize: 13,
                  color: "var(--brand-fg-muted)",
                  textAlign: "center",
                }}
              >
                Already a member?{" "}
                <button
                  type="button"
                  className="vi-link"
                  onClick={() => navigate("log-in")}
                  style={{
                    background: "none",
                    border: 0,
                    padding: 0,
                    font: "inherit",
                    fontWeight: 700,
                    textDecoration: "underline",
                    color: "var(--brand-fg)",
                    cursor: "pointer",
                  }}
                >
                  Log in
                </button>
              </p>
            </form>
          )}
        </section>

        {/* What to know */}
        <section aria-labelledby="know-heading" style={{ paddingTop: 28 }}>
          <h2
            id="know-heading"
            style={{ ...headingFont, fontSize: 21, margin: 0, marginBottom: 12 }}
          >
            Before you sign up
          </h2>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
            {[
              ["No email check", "Your account works the moment you create it."],
              [
                "No password reset in this version",
                "If you forget your password, we can't recover the account. Keep it somewhere safe.",
              ],
              [
                "Your password stays private",
                "It is stored hashed, never as plain text, and nobody else ever sees your email.",
              ],
            ].map(([t, d]) => (
              <li
                key={t}
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                  border: "1px solid var(--hairline)",
                  borderRadius: 18,
                  padding: 16,
                }}
              >
                <Icons.Check
                  width={20}
                  height={20}
                  aria-hidden="true"
                  style={{ flexShrink: 0, marginTop: 2, color: "var(--brand-accent)" }}
                />
                <p style={{ margin: 0, fontSize: 15 }}>
                  <strong style={{ fontSize: 16 }}>{t}.</strong>{" "}
                  <span style={{ color: "var(--brand-fg-muted)" }}>{d}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* Board preview */}
        <section aria-labelledby="preview-heading" style={{ paddingTop: 28 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 12,
            }}
          >
            <h2 id="preview-heading" style={{ ...headingFont, fontSize: 21, margin: 0 }}>
              Climbing the board this week
            </h2>
            <button
              type="button"
              className="vi-link"
              onClick={() => navigate("board")}
              style={{
                minHeight: 44,
                background: "none",
                border: 0,
                padding: 0,
                font: "inherit",
                fontSize: 15,
                fontWeight: 700,
                color: "var(--brand-fg)",
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              See the full board
            </button>
          </div>
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
            {BOARD_PREVIEW.map((idea, i) => (
              <li
                key={idea.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  border: "1px solid var(--hairline)",
                  borderRadius: 22,
                  padding: 16,
                }}
              >
                <span
                  style={{
                    flexShrink: 0,
                    minWidth: 64,
                    display: "inline-flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 0,
                    padding: "6px 12px",
                    borderRadius: 18,
                    border: "1px solid var(--brand-fg)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  <span style={{ color: "var(--brand-accent)", display: "inline-flex" }}>
                    {triangle}
                  </span>
                  <span style={{ ...headingFont, fontSize: 21, lineHeight: 1.2 }}>
                    {idea.votes}
                  </span>
                  <span style={{ fontSize: 13 }}>votes</span>
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", fontSize: 17, fontWeight: 600 }}>
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>#{i + 1}</span>{" "}
                    {idea.title}
                  </span>
                  <span style={{ display: "block", fontSize: 13, color: "var(--brand-fg-muted)" }}>
                    {idea.posted}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer style={{ borderTop: "1px solid var(--hairline)" }}>
        <div
          style={{
            ...shell,
            paddingTop: 24,
            paddingBottom: 24,
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            fontSize: 13,
            color: "var(--brand-fg-muted)",
          }}
        >
          <span>Voting idea V1. Ideas can't be edited or deleted once posted.</span>
          <button
            type="button"
            className="vi-link"
            onClick={() => navigate("how-it-works")}
            style={{
              minHeight: 44,
              background: "none",
              border: 0,
              padding: 0,
              font: "inherit",
              fontWeight: 700,
              textDecoration: "underline",
              color: "var(--brand-fg)",
              cursor: "pointer",
            }}
          >
            How it works
          </button>
        </div>
      </footer>
    </div>
  );
}
