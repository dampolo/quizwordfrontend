import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import styles from "./payment-cancelled.module.scss";

export default function PaymentCancelled() {
  const { t } = useTranslation();
  const invoiceNumber = useLocation().state?.invoiceNumber;

  return (
    <main className={styles["payment-cancelled"]}>
      <section className={styles.content}>
        <div className={styles.title}>
          <h1 className={styles.heading}>{t("PAYMENT.TITLE")}</h1>
        </div>

        <div className={styles.description}>
          {invoiceNumber != null && (
            <p role="status">{t("PAYMENT.PAYPAL_CANCELLED", { invoice: invoiceNumber })}</p>
          )}
          <Link className={styles.link} to="/my-quiz/settings/all-invoices">
            Deine Rechnung
          </Link>
        </div>
      </section>
    </main>
  );
}
