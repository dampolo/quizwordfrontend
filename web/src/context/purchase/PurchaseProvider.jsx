import { PurchaseProvider as SharedProvider } from "@quizword/shared/purchase/provider";
import useApi from "../api/useApi";
import { apiFetch } from "../../services/apiFetch";
import { toast } from "react-toastify";

export function PurchaseProvider({ children }) {
  const api = useApi();
  return <SharedProvider api={api} apiFetch={apiFetch} onError={toast.error}>{children}</SharedProvider>;
}
