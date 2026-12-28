import { useTranslation } from "react-i18next";
import BackButton from "../../components/BackButton/BackButton";
import "./help-desk.scss";

function HelpDesk() {
  const { t } = useTranslation();

  return (
    <main className="help-desk-main">
      <section className="help-desk">
        <BackButton
          to="/"
          className="back-button"
          label={t("WEBSITE.EXAMPLES.BACK_TO_HOME")}
        />
        <h1>{t("MOBILE.FAQ_TITLE")}</h1>

        <div className="help-desk-list-content">
          <details>
            <summary className="help-desk-button collapsible">
              {t("MOBILE.FAQ.WHAT.QUESTION")}
            </summary>
            <div className="help-desk-list-content">
              {t("MOBILE.FAQ.WHAT.ANSWER")}
            </div>
          </details>

          <details>
            <summary className="help-desk-button collapsible">
              {t("MOBILE.FAQ.COST.QUESTION")}
            </summary>
            <div className="help-desk-list-content">
              {t("MOBILE.FAQ.COST.ANSWER")}
            </div>
          </details>

          <details>
            <summary className="help-desk-button collapsible">
              {t("MOBILE.FAQ.WHO.QUESTION")}
            </summary>
            <div className="help-desk-list-content">
              {t("MOBILE.FAQ.WHO.ANSWER")}
            </div>
          </details>

          <details>
            <summary className="help-desk-button collapsible">
              {t("MOBILE.FAQ.DELETE_ACCOUNT.QUESTION")}
            </summary>
            <div className="help-desk-list-content">
              {t("MOBILE.FAQ.DELETE_ACCOUNT.ANSWER")}
            </div>
          </details>
        </div>
      </section>
    </main>
  );
}

export default HelpDesk;
