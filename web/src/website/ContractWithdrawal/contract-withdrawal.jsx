import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "react-toastify";

import PageTitle from "../../components/PageTitle/PageTitle";
import useApi from "../../context/api/useApi";
import { apiFetch } from "../../services/apiFetch";
import styles from "./contract-withdrawal.module.scss";

const receiptDateFormat = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium",
  timeStyle: "long",
  timeZone: "Europe/Berlin",
});

const refundMessages = {
  processing:
    "Die Vollerstattung wurde bei PayPal angestoßen. Sobald sie bestätigt ist, erhältst du die Gutschrift per E-Mail.",
  refunded:
    "Die Zahlung wurde bereits vollständig zurückerstattet. Deine Gutschrift findest du unter Rechnungen.",
  retry:
    "Der Widerruf ist eingegangen. Ob PayPal die Rückerstattung angenommen hat, konnte gerade nicht bestätigt werden.",
  review:
    "Der Widerruf ist eingegangen. Die Zahlung muss vor der Rückerstattung geprüft werden.",
};

// Render the withdrawal form for the account or the public page.
// invoiceId identifies the invoice in the account API. invoiceNumber pre-fills the displayed number.
function WithdrawalForm({ invoiceId, invoiceNumber }) {
  const api = useApi();
  const accountWithdrawal = invoiceId != null;
  const endpoint = accountWithdrawal
    ? `invoices/${encodeURIComponent(invoiceId)}/withdrawal/`
    : "contract-withdrawals/";
  const lastSubmission = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const retryRefund = receipt?.refund_status === "retry";

  // Send the withdrawal or retry the same submission, then display the receipt returned by Django.
  // body is the JSON string containing the validated form values.
  async function submitWithdrawal(body) {
    setIsSubmitting(true);
    try {
      const request = accountWithdrawal ? apiFetch : fetch;
      const response = await request(`${api}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });

      if (!response.ok) {
        if (response.status === 400) {
          const errors = await response.json().catch(() => null);
          const invoiceError = errors?.invoice_number?.[0];
          if (errors?.code?.[0] === "withdrawal_deadline_expired") {
            toast.error(
              invoiceError ??
                "Die gespeicherte Frist für diese Rechnung ist abgelaufen.",
            );
            return;
          }
          toast.error("Die angegebene Rechnungsnummer wurde nicht gefunden.");
          return;
        }
        if (response.status === 401) {
          toast.error(
            "Bitte melde dich erneut an und öffne den Widerruf über deine Rechnung.",
          );
          return;
        }
        if (response.status === 404) {
          toast.error(
            "Diese Rechnung ist für den Widerruf in deinem Konto nicht verfügbar.",
          );
          return;
        }
        if (response.status === 409) {
          toast.error(
            "Der Widerruf konnte mit diesen Angaben nicht erfasst werden. Bitte prüfe deine Angaben oder wende dich an den Support.",
          );
          return;
        }
        if (response.status === 429) {
          toast.error("Bitte versuche es in einer Minute erneut.");
          return;
        }
        throw new Error("Withdrawal request failed");
      }
      setReceipt(await response.json());
    } catch {
      toast.error(
        receipt
          ? "Der erneute Versuch ist fehlgeschlagen. Bitte versuche es noch einmal."
          : "Der Widerruf konnte nicht übermittelt werden. Bitte versuche es erneut.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // Read and validate the form before sending it. event is the browser's form submission event.
  function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const fields = {
      first_name: formData.get("first_name").trim(),
      last_name: formData.get("last_name").trim(),
    };
    if (!accountWithdrawal) {
      fields.email = formData.get("email").trim();
      fields.invoice_number = formData.get("invoice_number").trim();
    }

    if (
      !fields.first_name ||
      !fields.last_name ||
      (!accountWithdrawal && !fields.invoice_number)
    ) {
      toast.error(
        "Bitte gib deinen Vor- und Nachnamen sowie die Rechnungsnummer ein.",
      );
      return;
    }

    lastSubmission.current = JSON.stringify(fields);
    submitWithdrawal(lastSubmission.current);
  }

  return (
    <main className={styles.withdrawal}>
      <PageTitle title="Vertrag widerrufen" />
      <section className={styles.content}>
        <h1>Vertrag widerrufen</h1>
        {receipt ? (
          <>
            <div className={styles.receipt} role="status">
              <p>
                {receipt.already_received
                  ? "Dein Widerruf ist bereits am "
                  : "Dein Widerruf ist am "}
                <time dateTime={receipt.received_at}>
                  {receiptDateFormat.format(new Date(receipt.received_at))}
                </time>{" "}
                bei uns eingegangen.
              </p>
              <p>
                {receipt.confirmation_sent
                  ? "Die Eingangsbestätigung wurde per E-Mail gesendet."
                  : "Die Eingangsbestätigung konnte gerade nicht per E-Mail gesendet werden."}
              </p>
              {receipt.refund_status && (
                <p>{refundMessages[receipt.refund_status]}</p>
              )}
            </div>
            {(!receipt.confirmation_sent || retryRefund) && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => submitWithdrawal(lastSubmission.current)}
              >
                {isSubmitting
                  ? "Wird gesendet …"
                  : retryRefund
                    ? "Rückerstattung erneut anstoßen"
                    : "Eingangsbestätigung erneut senden"}
              </button>
            )}
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <label htmlFor="withdrawal-first-name">Vorname</label>
            <input
              id="withdrawal-first-name"
              name="first_name"
              autoComplete="given-name"
              maxLength={150}
              required
            />

            <label htmlFor="withdrawal-last-name">Nachname</label>
            <input
              id="withdrawal-last-name"
              name="last_name"
              autoComplete="family-name"
              maxLength={150}
              required
            />

            <label htmlFor="withdrawal-invoice">Rechnungsnummer</label>
            <input
              id="withdrawal-invoice"
              name="invoice_number"
              defaultValue={invoiceNumber}
              maxLength={50}
              readOnly={accountWithdrawal}
              disabled={accountWithdrawal}
              required
            />

            {!accountWithdrawal && (
              <>
                <label htmlFor="withdrawal-email">
                  E-Mail-Adresse für die Eingangsbestätigung
                </label>
                <input
                  id="withdrawal-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={150}
                  required
                />
              </>
            )}

            <p>Ich widerrufe den Vertrag zur angegebenen Rechnungsnummer.</p>
            <button
              type="submit"
              className="main-quiz-button"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Wird gesendet …" : "Widerruf bestätigen"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}

// Open the form with the invoice details supplied by the React Router link, when available.
export default function ContractWithdrawal() {
  const { key, state } = useLocation();
  console.log(key, state);

  return (
    <WithdrawalForm
      key={key}
      invoiceId={state?.invoiceId}
      invoiceNumber={state?.invoiceNumber}
    />
  );
}
