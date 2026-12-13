import useApi from "../api/useApi";
import useApiFetch from "../api/useApiFetch";

import PurchaseContext from "./PurchaseContext";

/** Makes checkout, pricing, and invoice requests available through PurchaseContext. */
export function PurchaseProvider({
  children,
  api: apiOverride,
  apiFetch: fetchOverride,
  request,
  onError = console.error,
}) {
  const contextApi = useApi();
  const api = apiOverride ?? contextApi;
  const defaultFetch = useApiFetch(request, api);
  const apiFetch = fetchOverride ?? defaultFetch;

  /**
   * Checks whether the customer can buy the selected plan.
   * Returns null when allowed, an object containing the conflict code on HTTP 409,
   * and throws an error for other failures.
   */
  async function checkPurchase(aboChoice) {
    const response = await apiFetch(
      `${api}check-customer/${encodeURIComponent(aboChoice)}/`,
    );

    if (response.status === 200) {
      return null;
    }

    let data;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (response.status === 409) {
      return { code: data?.code };
    }

    const error = new Error(
      data?.message ?? data?.detail ?? "Failed to check the purchase.",
    );
    error.response = data;
    throw error;
  }


  /** Validates a voucher for the selected plan, returns the discount details, and throws on failure. */
  async function checkDiscountCode(payload) {
    try {
      const response = await apiFetch(`${api}discount-codes/validate_code/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        const error = new Error("Fail to check the code");
        error.response = data;
        throw error;
      }
      return data;
    } catch (error) {
      console.error("Email change failed:", error);
      throw error;
    }
  }


  /** Creates or captures a PayPal order and returns the backend response. Throws on failure. */
  async function postPayPalOrder(action, body) {
    const response = await apiFetch(`${api}paypal/${action}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.discount_code?.[0] ?? data.detail ?? data.error ?? data.message,
      );
    }
    return data;
  }


  /**
   * Loads the service catalog and its prices.
   * Reports failures through onError and resolves to undefined.
   */
  async function getServiceCatalog() {
    try {
      const response = await apiFetch(`${api}service-catalog/`);

      if (!response.ok) {
        throw new Error("Failed to load prices.");
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error(error);
      onError("Failed to load quizzes.");
    }
  }


  /**
   * Loads the invoices available to the signed-in user.
   * Reports failures through onError and resolves to undefined.
   */
  async function getInvoices() {
    try {
      const response = await apiFetch(`${api}invoices/`);

      if (!response.ok) {
        throw new Error("Failed to load invoices.");
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error(error);
      onError("Failed to load invoices.");
    }
  }


  return (
    <PurchaseContext.Provider
      value={{
        checkPurchase,
        checkDiscountCode,
        getServiceCatalog,
        postPayPalOrder,
        getInvoices,
      }}
    >
      {children}
    </PurchaseContext.Provider>
  );
}
