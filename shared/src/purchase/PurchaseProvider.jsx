import useApi from "../api/useApi";
import useApiFetch from "../api/useApiFetch";

import PurchaseContext from "./PurchaseContext";

export function PurchaseProvider({
  children,
  api: apiOverride,
  apiFetch: fetchOverride,
  request,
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
      console.log(data);

      return data;
    } catch (error) {
      console.error("Email change failed:", error);
      throw error;
    }
  }

  return (
    <PurchaseContext.Provider value={{ checkDiscountCode }}>
      {children}
    </PurchaseContext.Provider>
  );
}
