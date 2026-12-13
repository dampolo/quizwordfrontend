import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { toast } from "react-toastify";
import usePurchase from "@quizword/shared/purchase/usePurchase";
import AllInvoices from "../../../quiz/my-quiz/Settings/AllInvoices/all-invoices";
import PaymentSuccess from "../PaymentSuccess/payment-success";
import PayPal from "./paypal";

vi.hoisted(() => {
  vi.stubEnv("VITE_PAYPAL_CLIENT_ID", "test-client-id");
  vi.stubEnv("VITE_PAYPAL_LIVE", "false");
});

vi.mock("react-i18next", () => {
  const t = (key, values) => values ? `${key} ${values.invoice}` : key;
  return { useTranslation: () => ({ t, i18n: { resolvedLanguage: "de" } }) };
});
vi.mock("../../../context/auth/useAuth", () => ({
  useAuth: () => ({ isAuthenticated: true, loading: false }),
}));
vi.mock("@quizword/shared/purchase/usePurchase", () => ({ default: vi.fn() }));
vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), info: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});


async function renderPayPal(
  createInstance,
  initialEntry = {
    pathname: "/price/paypal",
    search: "?program=pro",
    state: { discountCode: "QUIZ20", grossAmount: "1234.56" },
  },
  invoiceIdToOpen,
) {
  const { container } = render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/price/paypal" element={<PayPal />} />
        <Route path="/price/payment-success" element={<PaymentSuccess />} />
        <Route path="/my-quiz/settings/all-invoices" element={<AllInvoices />} />
      </Routes>
    </MemoryRouter>,
  );
  if (invoiceIdToOpen != null) {
    const payLink = await waitFor(() => {
      const link = container.querySelector(`a[href="/price/paypal?invoiceId=${invoiceIdToOpen}"]`);
      expect(link).not.toBeNull();
      return link;
    });
    expect(container.querySelectorAll('a[href^="/price/paypal?invoiceId="]')).toHaveLength(1);
    expect(container.querySelectorAll('a[href$="/pdf/?download=true"]')).toHaveLength(1);
    fireEvent.click(payLink);
  }
  const script = await waitFor(() => {
    const sdkScript = document.head.querySelector('script[src$="/web-sdk/v6/core"]');
    expect(sdkScript?.src).toBe("https://www.sandbox.paypal.com/web-sdk/v6/core");
    return sdkScript;
  });
  vi.stubGlobal("paypal", { version: "6.0.0", createInstance });
  await act(async () => {
    script.dispatchEvent(new Event("load"));
  });
  script.remove();

  return {
    payButton: container.querySelector('button[type="button"]'),
    total: container.querySelector(".paypal__total dd"),
    get confirmation() { return container.querySelector('[role="status"]'); },
    get myQuizLink() { return container.querySelector('a[href="/my-quiz/all-words"]'); },
  };
}


function mockPayPalSdk() {
  const start = vi.fn();
  const findEligibleMethods = vi.fn().mockResolvedValue({ isEligible: () => true });
  const createInstance = vi.fn().mockResolvedValue({
    findEligibleMethods,
    createPayPalOneTimePaymentSession: ({ onApprove }) => ({
      start: start.mockImplementation(async (_options, order) => onApprove(await order)),
      destroy: vi.fn(),
    }),
  });
  return { start, createInstance, findEligibleMethods };
}


test("displays the total in euros and retries capture without creating a second order", async () => {
  const postPayPalOrder = vi.fn()
    .mockResolvedValueOnce({ orderID: "ORDER123" })
    .mockRejectedValueOnce(new Error("Connection lost"))
    .mockResolvedValueOnce({ status: "success", invoice_number: "QW-2026-001" });
  usePurchase.mockReturnValue({ postPayPalOrder });

  const { start, createInstance, findEligibleMethods } = mockPayPalSdk();
  const checkout = await renderPayPal(createInstance);
  const { payButton, total } = checkout;
  expect(createInstance).toHaveBeenCalledWith(expect.objectContaining({
    components: ["paypal-payments"],
    pageType: "checkout",
  }));
  expect(findEligibleMethods).toHaveBeenCalledWith({ currencyCode: "EUR" });
  expect(total?.textContent).toBe("1.234,56\u00A0€");
  fireEvent.click(payButton);

  await waitFor(() => {
    expect(toast.error).toHaveBeenCalledWith("PAYMENT.PAYPAL_CAPTURE_ERROR");
    expect(payButton.disabled).toBe(false);
  });
  fireEvent.click(payButton);

  await waitFor(() => {
    expect(checkout.confirmation?.textContent).toBe("PAYMENT.PAYPAL_SUCCESS QW-2026-001");
  });
  expect(checkout.myQuizLink).not.toBeNull();
  expect(start).toHaveBeenCalledOnce();
  expect(postPayPalOrder.mock.calls).toEqual([
    ["create-order", { abo_choice: "pro", discount_code: "QUIZ20" }],
    ["capture-order", { orderID: "ORDER123" }],
    ["capture-order", { orderID: "ORDER123" }],
  ]);
});


test("resumes an open invoice from the list using the existing PayPal order", async () => {
  const postPayPalOrder = vi.fn()
    .mockResolvedValueOnce({
      status: "approval_required", orderID: "EXISTING19", abo_choice: "premium", gross_amount: "5.00",
    })
    .mockResolvedValueOnce({ status: "success", invoice_number: "#000001" });
  const getInvoices = vi.fn().mockResolvedValue([
    { id: 19, invoice_type: "invoice", payment_method: "paypal", invoice_status: "unpaid" },
    { id: 20, invoice_type: "invoice", payment_method: "paypal", invoice_status: "paid" },
  ]);
  usePurchase.mockReturnValue({ getInvoices, postPayPalOrder });

  const { start, createInstance } = mockPayPalSdk();
  const checkout = await renderPayPal(createInstance, "/my-quiz/settings/all-invoices", 19);

  expect(checkout.total?.textContent).toBe("5,00\u00A0€");
  fireEvent.click(checkout.payButton);

  await waitFor(() => {
    expect(checkout.confirmation?.textContent).toBe("PAYMENT.PAYPAL_SUCCESS #000001");
  });
  expect(start).toHaveBeenCalledOnce();
  expect(postPayPalOrder.mock.calls).toEqual([
    ["resume-order", { invoice_id: "19" }],
    ["capture-order", { orderID: "EXISTING19" }],
  ]);
});


test("requests approval of a replacement when the approved order expires during capture", async () => {
  const postPayPalOrder = vi.fn()
    .mockResolvedValueOnce({
      status: "capture_required", orderID: "EXPIRED19", abo_choice: "premium", gross_amount: "5.00",
    })
    .mockResolvedValueOnce({ status: "approval_required", orderID: "REPLACEMENT19" })
    .mockResolvedValueOnce({ status: "success", invoice_number: "#000001" });
  usePurchase.mockReturnValue({ postPayPalOrder });

  const { start, createInstance } = mockPayPalSdk();
  const checkout = await renderPayPal(createInstance, "/price/paypal?invoiceId=19");
  fireEvent.click(checkout.payButton);

  await waitFor(() => {
    expect(postPayPalOrder).toHaveBeenCalledWith("capture-order", { orderID: "EXPIRED19" });
    expect(checkout.payButton.disabled).toBe(false);
  });
  expect(start).not.toHaveBeenCalled();
  fireEvent.click(checkout.payButton);

  await waitFor(() => {
    expect(checkout.confirmation?.textContent).toBe("PAYMENT.PAYPAL_SUCCESS #000001");
  });
  expect(start).toHaveBeenCalledOnce();
  expect(postPayPalOrder.mock.calls).toEqual([
    ["resume-order", { invoice_id: "19" }],
    ["capture-order", { orderID: "EXPIRED19" }],
    ["capture-order", { orderID: "REPLACEMENT19" }],
  ]);
});
