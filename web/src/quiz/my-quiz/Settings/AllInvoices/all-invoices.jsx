import { useEffect, useEffectEvent, useState } from "react";
import { Link } from "react-router-dom";
import usePurchase from "@quizword/shared/purchase/usePurchase";
import useApi from "../../../../context/api/useApi";
import PageTitle from "../../../../components/PageTitle/PageTitle";
import PreLoader from "../../../../components/PreLoader/PreLoader";
import styles from "./all-invoices.module.scss";

const paymentMethods = {
  paypal: "PayPal",
  bank_transfer: "Bank Transfer",
  payu: "PayU",
  stripe: "Stripe",
};

const issueDateFormat = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium",
  timeStyle: "short",
});

function canPayInvoice(invoice) {
  return (
    invoice.invoice_type === "invoice" &&
    invoice.payment_method === "paypal" &&
    ["pending", "unpaid"].includes(invoice.invoice_status)
  );
}

export default function AllInvoices() {
  const { getInvoices } = usePurchase();
  const api = useApi();
  const [invoices, setInvoices] = useState(null);
  const fetchInvoices = useEffectEvent(() => getInvoices());

  const today = new Date();


  useEffect(() => {
    let active = true;

    async function loadInvoices() {
      const data = await fetchInvoices();
      if (active) {
        setInvoices(data);
      }
    }

    loadInvoices();

    return () => {
      active = false;
    };
  }, [api]);

  const refundedInvoiceIds = new Set(
    invoices
      ?.filter((invoice) => invoice.invoice_type === "credit_note")
      .map((invoice) => invoice.related_invoice),
  );

  return (
    <section className={styles.invoices}>
      <PageTitle title="Invoices" />
      <h1 id="invoices-title">Rechnungen</h1>

      <div className={styles["invoice-list"]}>
        <div
          className={styles["table-scroll"]}
          role="region"
          aria-labelledby="invoices-title"
          tabIndex={0}
        >
          <table aria-labelledby="invoices-title">
            <thead>
              <tr>
                <th scope="col">Invoice Number</th>
                <th scope="col">Gross Amount</th>
                <th scope="col">Payment Method</th>
                <th scope="col">Abo Choice</th>
                <th scope="col">Invoice Status</th>
                <th scope="col">Is Finalized</th>
                <th scope="col">Issue Date</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {invoices?.length ? (
                invoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <th scope="row">
                      <div>
                        {invoice.invoice_type === "credit_note" &&
                          `Gutschrift zu ${invoice.related_invoice}`}
                      </div>

                      <a
                        className={styles.invoice_number}
                        href={`${api}invoices/${encodeURIComponent(invoice.id)}/pdf/`}
                      >
                        {invoice.invoice_number || "—"}
                      </a>
                    </th>
                    <td>{invoice.gross_amount}</td>
                    <td>
                      {paymentMethods[invoice.payment_method] ??
                        (invoice.payment_method || "—")}
                    </td>
                    <td className={styles.capitalized}>
                      {invoice.abo_choice || "—"}
                    </td>
                    <td className={styles.capitalized}>
                      {invoice.invoice_status || "—"}
                    </td>
                    <td>
                      {invoice.is_finalized ? (
                        <span
                          className={styles.finalized}
                          role="img"
                          aria-label="Yes"
                        >
                          ✓
                        </span>
                      ) : (
                        "No"
                      )}
                    </td>
                    <td>
                      {invoice.issue_date ? (
                        <time dateTime={invoice.issue_date}>
                          {issueDateFormat.format(new Date(invoice.issue_date))}
                        </time>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>
                      <div className={styles.actions}>
                        {canPayInvoice(invoice) ? (
                          <Link
                            className={styles.download}
                            to={`/price/paypal?${new URLSearchParams({ invoiceId: invoice.id })}`}
                          >
                            Jetzt bezahlen
                          </Link>
                        ) : (
                          <a
                            className={styles.download}
                            href={`${api}invoices/${encodeURIComponent(invoice.id)}/pdf/?download=true`}
                          >
                            Get PDF
                          </a>
                        )}
                        {new Date(invoice.withdrawal_deadline_at) > today &&
                          invoice.invoice_type === "invoice" &&
                          invoice.invoice_status === "paid" &&
                          invoice.invoice_number &&
                          !refundedInvoiceIds.has(invoice.invoice_number) && (
                            <Link
                              className={`${styles.withdrawal}`}
                              to="/contract-withdrawal"
                              state={{
                                invoiceId: invoice.id,
                                invoiceNumber: invoice.invoice_number,
                              }}
                            >
                              Vertrag widerrufen
                            </Link>
                          )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className={styles["list-message"]}>
                    {invoices === null ? (
                      <div className={styles["preloader-container"]}>
                        <PreLoader label="Loading invoices" />
                      </div>
                    ) : invoices === undefined ? (
                      "Failed to load invoices."
                    ) : (
                      "No invoices."
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
