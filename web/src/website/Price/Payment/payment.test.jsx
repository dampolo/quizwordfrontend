import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import usePurchase from "@quizword/shared/purchase/usePurchase";
import { toast } from "react-toastify";
import { useAuth } from "../../../context/auth/useAuth";
import EditProfile from "../../../quiz/my-quiz/Profile/EditProfile/edit-profile";
import Payment from "./payment";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key) => key, i18n: { resolvedLanguage: "de" } }),
}));
vi.mock("@quizword/shared/purchase/usePurchase", () => ({ default: vi.fn() }));
vi.mock("../../../context/auth/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("react-toastify", () => ({
  toast: { error: vi.fn(), info: vi.fn(), success: vi.fn() },
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});


function CurrentLocation() {
  const { pathname, search } = useLocation();
  return <output data-testid="location">{pathname}{search}</output>;
}


function renderCheckout(path) {
  const updateProfile = vi.fn().mockResolvedValue({});
  useAuth.mockReturnValue({ profile: { username: "customer" }, updateProfile, isAuthenticated: true });

  const checkPurchase = vi.fn().mockRejectedValue({ response: { code: "profile_incomplete" } });
  usePurchase.mockReturnValue({
    checkPurchase,
    checkDiscountCode: vi.fn().mockResolvedValue({ amounts: { gross_amount: 100 } }),
  });

  const { container, getByTestId } = render(
    <MemoryRouter initialEntries={[path]}>
      <CurrentLocation />
      <Routes>
        <Route path="/price/payment" element={<Payment />} />
        <Route path="/my-quiz/edit-profile" element={<EditProfile />} />
        <Route path="/my-quiz/profile" element={<div />} />
      </Routes>
    </MemoryRouter>,
  );

  return {
    updateProfile,
    checkPurchase,
    get location() { return getByTestId("location").textContent; },
    get buy() { return container.querySelector('button.checkout__buy[type="button"]'); },
    get editBilling() { return container.querySelector('a[href="/my-quiz/edit-profile"]'); },
    get street() { return container.querySelector('input[name="street"]'); },
    get save() { return container.querySelector('button[type="submit"]'); },
  };
}


it.each(["premium", "pro"])("returns to the %s checkout after saving billing details", async (program) => {
  const checkoutPath = `/price/payment?program=${program}`;
  const checkout = renderCheckout(checkoutPath);

  await waitFor(() => expect(checkout.buy?.disabled).toBe(false));
  fireEvent.click(checkout.buy);
  await waitFor(() => expect(checkout.editBilling).not.toBeNull());
  expect(checkout.checkPurchase).toHaveBeenCalledWith(program);
  expect(checkout.location).toBe(checkoutPath);

  fireEvent.click(checkout.editBilling);
  expect(checkout.location).toBe("/my-quiz/edit-profile");
  fireEvent.change(checkout.street, { target: { value: "Hauptstraße" } });
  fireEvent.click(checkout.save);

  await waitFor(() => expect(checkout.location).toBe(checkoutPath));
  expect(checkout.updateProfile).toHaveBeenCalledWith(expect.objectContaining({ street: "Hauptstraße" }));
});


it("keeps the profile form open when saving from checkout fails", async () => {
  const checkout = renderCheckout("/price/payment?program=pro");
  checkout.updateProfile.mockRejectedValueOnce({ response: { data: { postcode: ["Invalid postcode"] } } });
  await waitFor(() => expect(checkout.buy?.disabled).toBe(false));
  fireEvent.click(checkout.buy);
  await waitFor(() => expect(checkout.editBilling).not.toBeNull());
  fireEvent.click(checkout.editBilling);
  fireEvent.click(checkout.save);

  await waitFor(() => expect(toast.error).toHaveBeenCalledOnce());
  expect(checkout.location).toBe("/my-quiz/edit-profile");
});


it("returns a regular profile edit to the profile page", async () => {
  const checkout = renderCheckout("/my-quiz/edit-profile");
  fireEvent.click(checkout.save);

  await waitFor(() => expect(checkout.location).toBe("/my-quiz/profile"));
});
