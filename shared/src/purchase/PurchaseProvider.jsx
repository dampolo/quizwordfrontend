import useApi from "../api/useApi";
import useApiFetch from "../api/useApiFetch";

import PurchaseContext from "./PurchaseContext";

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


  async function postPayPalOrder(action, body) {
    const response = await apiFetch(`${api}paypal/${action}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.discount_code?.[0] ?? data.detail ?? data.error);
    }
    return data;
  }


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

  return (
    <PurchaseContext.Provider
      value={{ checkDiscountCode, getServiceCatalog, postPayPalOrder }}
    >
      {children}
    </PurchaseContext.Provider>
  );
}
