import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import BackButton from "../../../components/BackButton/BackButton";
import styles from "./invalid-link.module.scss";

function InvalidLink() {
  const { t } = useTranslation();

  return (
    <main className={styles["invalid-link"]}>
      <section className={styles["content"]}>
        <BackButton to="/login" label={t("CREATE_ACCOUNT.BACK_TO_LOGIN")} />
        <div className={styles["title"]}>
          <h1 className={styles["heading"]}>{t("CONFIRMATION.INVALID_LINK_TITLE")}</h1>
        </div>
        <div className={styles["description"]}>
          <p>{t("CONFIRMATION.INVALID_LINK_DESCRIPTION")}</p>
          <Link className={styles["link"]} to="/resend-new-link">
            {t("VERIFY_EMAIL_REQUIRED.RESEND_LINK")}
          </Link>
        </div>
      </section>
    </main>
  );
}

export default InvalidLink;
