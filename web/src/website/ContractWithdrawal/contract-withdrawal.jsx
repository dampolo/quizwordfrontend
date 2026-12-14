import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "react-toastify";

import PageTitle from "../../components/PageTitle/PageTitle";
import useApi from "../../context/api/useApi";
import styles from "./contract-withdrawal.module.scss";

const receiptDateFormat = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium",
  timeStyle: "long",
  timeZone: "Europe/Berlin",
});


function WithdrawalForm({ invoiceNumber }) {
  const api = useApi();
  const lastSubmission = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  async function submitWithdrawal(body) {
    setIsSubmitting(true);
    try {
      const response = await fetch(`${api}contract-withdrawals/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (!response.ok) {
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
          ? "Die Eingangsbestätigung konnte nicht erneut gesendet werden."
          : "Der Widerruf konnte nicht übermittelt werden. Bitte versuche es erneut.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }


  function handleSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const fields = {
      first_name: formData.get("first_name").trim(),
      last_name: formData.get("last_name").trim(),
      email: formData.get("email").trim(),
      invoice_number: formData.get("invoice_number").trim(),
    };

    if (!fields.first_name || !fields.last_name || !fields.invoice_number) {
      toast.error("Bitte gib deinen Vor- und Nachnamen sowie die Rechnungsnummer ein.");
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
            </div>
            {!receipt.confirmation_sent && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => submitWithdrawal(lastSubmission.current)}
              >
                {isSubmitting ? "Wird gesendet …" : "Eingangsbestätigung erneut senden"}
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
              required
            />

            <label htmlFor="withdrawal-email">E-Mail-Adresse für die Eingangsbestätigung</label>
            <input
              id="withdrawal-email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={150}
              required
            />

            <p>Ich widerrufe den Vertrag zur angegebenen Rechnungsnummer.</p>
            <button type="submit" className="main-quiz-button" disabled={isSubmitting}>
              {isSubmitting ? "Wird gesendet …" : "Widerruf bestätigen"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}


export default function ContractWithdrawal() {
  const { key, state } = useLocation();
  return <WithdrawalForm key={key} invoiceNumber={state?.invoiceNumber} />;
}
