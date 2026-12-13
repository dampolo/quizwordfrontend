import styles from "./settings.module.scss";
import { Link } from "react-router-dom";

export default function Settings() {
  return (
    <div className={styles["profile-user"]}>
      <h1>Einstellungen</h1>
      <h2 className={styles["features-title"]}>Rechnungen:</h2>
      <div className={styles["profile-user__card"]}>
        <p>
          Du kannst hier alle deine Rechnungen anschauen.
        </p>
        <Link
          to="/my-quiz/settings/all-invoices"
          className={`main-quiz-button ${styles["invoice-btn"]}`}
        >
          {" "}
          Rechnungen
        </Link>
      </div>
    </div>
  );
}
