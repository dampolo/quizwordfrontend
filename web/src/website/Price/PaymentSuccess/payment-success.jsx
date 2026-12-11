import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import styles from "./payment-success.module.scss";

export default function PaymentSuccess() {
  const { t } = useTranslation();
  const invoiceNumber = useLocation().state?.invoiceNumber;

  return (
    <main className={styles["payment-success"]}>
      <section className={styles.content}>
        <div className={styles.title}>
          <h1 className={styles.heading}>{t("PAYMENT.TITLE")}</h1>
        </div>

        <div className={styles.description}>
          {invoiceNumber != null && (
            <p role="status">{t("PAYMENT.PAYPAL_SUCCESS", { invoice: invoiceNumber })}</p>
          )}
          <Link className={styles.link} to="/my-quiz/all-words">
            Zu My Quiz
          </Link>
        </div>
      </section>
    </main>
  );
}
