import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { homePages } from "../../i18n/home-pages";
import styles from "./page-not-found.module.scss";
import PageTitle from "../PageTitle/PageTitle";

function PageNotFound() {
  const { t, i18n } = useTranslation();
  const title = t("PAGE_NOT_FOUND.TITLE");
  const homePath = homePages[i18n.resolvedLanguage ?? "en"].path;

  return (
    <main className={styles["page-not-found"]}>
      <PageTitle title={title} />
      <section className={styles["content"]}>
        <div className={styles["title"]}>
          <h1 className={styles["heading"]}>404 – {title}</h1>
        </div>

        <div className={styles["description"]}>
          <p>{t("PAGE_NOT_FOUND.DESCRIPTION")}</p>
          <Link className={styles["link"]} to={homePath}>
            {t("PAGE_NOT_FOUND.BACK_TO_HOME")}
          </Link>
        </div>
      </section>
    </main>
  );
}

export default PageNotFound;
