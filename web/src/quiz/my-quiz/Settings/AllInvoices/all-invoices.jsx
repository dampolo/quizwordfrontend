import { useEffect } from "react";
import usePurchase from "@quizword/shared/purchase/usePurchase";


export default function AllInvoices() {
  const { getInvoices } = usePurchase();

  useEffect(() => {
    async function loadInvoices() {
      const invoices = await getInvoices();
      if (invoices !== undefined) {
        console.log("Rechnungen:", invoices);
      }
    }

    loadInvoices();
  }, [getInvoices]);

  return null;
}
