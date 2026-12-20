import styles from "./settings.module.scss";
import { Link } from "react-router-dom";

export default function Settings() {
  return (
    <div className={styles["settings"]}>
      <h1>Einstellungen</h1>
      <h2 className={styles["features-title"]}>Rechnungen:</h2>
      <div className={styles["settings__card"]}>
        <p>Du kannst hier alle deine Rechnungen anschauen.</p>
        <Link
          to="/my-quiz/settings/all-invoices"
          className={`main-quiz-button ${styles["invoice-btn"]}`}
        >
          {" "}
          Rechnungen
        </Link>
      </div>

      <h2 className={styles["features-title"]}>Jahresabo:</h2>
      <div className={styles["settings__card"]}>
        <p>Du kannst hier alle dein Jahresabo kündigen.</p>
        <Link
          to="/my-quiz/settings/all-invoices"
          className={`main-quiz-button ${styles["invoice-btn"]}`}
        >
          {" "}
          Kündigen
        </Link>
      </div>
    </div>
  );
}
