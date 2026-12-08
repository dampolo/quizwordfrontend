import { useContext } from "react";
import PurchaseContext from "./PurchaseContext";

export default function usePurchase() {
    return useContext(PurchaseContext)
}