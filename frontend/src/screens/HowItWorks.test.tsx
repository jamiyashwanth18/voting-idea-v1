import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import HowItWorks from "./HowItWorks";

function renderScreen() {
  return render(
    <MemoryRouter>
      <HowItWorks />
    </MemoryRouter>,
  );
}

describe("HowItWorks", () => {
  it("[AC-042] explains sign-up, logging in and logging out", () => {
    renderScreen();
    expect(screen.getByText("Sign up with your email and a password")).toBeTruthy();
    expect(screen.getByText("Log in whenever you come back")).toBeTruthy();
    expect(screen.getByText("Log out when you are done")).toBeTruthy();
  });

  it("[AC-042] states the posting limits", () => {
    renderScreen();
    expect(screen.getByText("Titles run up to 100 characters")).toBeTruthy();
    expect(screen.getByText("Descriptions run up to 500 characters")).toBeTruthy();
  });

  it("[AC-042] states one vote per idea, no edit or delete and no password reset", () => {
    renderScreen();
    expect(screen.getByText("One vote per idea")).toBeTruthy();
    expect(screen.getByText("Ideas cannot be edited or deleted")).toBeTruthy();
    expect(screen.getByText("There is no password reset in this version")).toBeTruthy();
  });

  it("[AC-042] narrows the rules by search and shows an empty state", () => {
    renderScreen();
    const input = screen.getByLabelText("Find a rule");
    fireEvent.change(input, { target: { value: "password" } });
    expect(screen.getByText("There is no password reset in this version")).toBeTruthy();
    expect(screen.queryByText("One vote per idea")).toBeNull();
    fireEvent.change(input, { target: { value: "zzzz" } });
    expect(screen.getByRole("status")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByText("One vote per idea")).toBeTruthy();
  });
});
