import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { useAuth } from "@quizword/shared/auth/useAuth";
import usePurchase from "@quizword/shared/purchase/usePurchase";
import Price from "./price";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key) => key }),
}));
vi.mock("@quizword/shared/auth/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("@quizword/shared/purchase/usePurchase", () => ({ default: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it.each([
  ["a visitor", { user: null, loading: false }],
  ["a regular user", { user: { is_superuser: false }, loading: false }],
  ["a pending session", { user: { is_superuser: true }, loading: true }],
])("shows the free notice without loading plans for %s", (_, auth) => {
  useAuth.mockReturnValue(auth);

  render(<Price />, { wrapper: MemoryRouter });

  expect(screen.getByText("PRICE.FREE")).toBeTruthy();
  expect(screen.queryByRole("article")).toBeNull();
  expect(usePurchase).not.toHaveBeenCalled();
});

it("shows the free notice and loads plans for a confirmed superuser", async () => {
  useAuth.mockReturnValue({ user: { is_superuser: true }, loading: false });
  const getServiceCatalog = vi.fn().mockResolvedValue([
    { abo_choice: "premium", amount: 12 },
  ]);
  usePurchase.mockReturnValue({ getServiceCatalog });

  render(<Price />, { wrapper: MemoryRouter });

  expect(screen.getByText("PRICE.FREE")).toBeTruthy();
  expect(await screen.findByText("€ 12")).toBeTruthy();
  expect(getServiceCatalog).toHaveBeenCalledTimes(1);
});
