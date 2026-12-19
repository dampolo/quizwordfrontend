import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import "./price.scss";
import PageTitle from "../../../components/PageTitle/PageTitle";
import BackButton from "../../../components/BackButton/BackButton";
import usePurchase from "@quizword/shared/purchase/usePurchase";
import { toast } from "react-toastify";
import { useEffect, useRef, useState } from "react";

function Price() {
  const { t } = useTranslation();
  const { getServiceCatalog } = usePurchase();

  const [service, setService] = useState([]);
  const catalogRequest = useRef(null);

  const amountPremium = service.find(item => item.abo_choice === "premium")?.amount;
  const amountPro = service.find(item => item.abo_choice === "pro")?.amount

  const aboChoicePremium = service.find(item => item.abo_choice === "premium")?.abo_choice;
  const aboChoicePro = service.find(item => item.abo_choice === "pro")?.abo_choice


  const formatter = new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  useEffect(() => {
    let active = true;

    // Reuse the request if React runs this effect again during the same visit.
    const request = (catalogRequest.current ??= getServiceCatalog());

    async function loadServiceCatalog() {
      try {
        const response = await request;

        if (active && Array.isArray(response)) {
          setService(response);
        }
      } catch (error) {
        if (active) {
          toast.error(error?.response?.message ?? "Failed to load prices.");
        }
      }
    }

    loadServiceCatalog();

    return () => {
      active = false;
    };
  }, [getServiceCatalog]);

  return (
    <main className="main-price">
      <PageTitle title="Price" />
      <BackButton to="/" className="back-button" aria-label={t("BACK")} />
      <section className="pricing" aria-labelledby="pricing-title">
        <header className="pricing-header">
          <span className="pricing-badge">
            <span aria-hidden="true">✦</span> {t("PRICING.BADGE")}
          </span>
          <h1 id="pricing-title">{t("PRICING.TITLE")}</h1>
          <p>{t("PRICING.DESCRIPTION")}</p>
        </header>

        <div className="pricing-plans">
          <article
            className="plan plan--standard"
            aria-labelledby="pricing-standard"
          >
            <div className="plan-header">
              <h2 id="pricing-standard">
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/words.svg)" }}
                />
                Standard
              </h2>
              <span className="plan-badge">{t("PRICING.STANDARD.BADGE")}</span>
            </div>
            <p className="plan-description">
              {t("PRICING.STANDARD.DESCRIPTION")}
            </p>
            <p className="plan-price">
              <strong>€ 0</strong>
            </p>

            <ul className="plan-features">
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/words.svg)" }}
                />
                {t("PRICING.STANDARD.FEATURES.VOCABULARY_LISTS")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/flip-card.svg)" }}
                />
                {t("PRICING.STANDARD.FEATURES.FLASHCARDS")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{
                    "--pricing-icon": "url(/assets/multiple-choice.svg)",
                  }}
                />
                {t("PRICING.STANDARD.FEATURES.DAILY_QUIZZES")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/progress.svg)" }}
                />
                {t("PRICING.STANDARD.FEATURES.PROGRESS_TRACKING")}
              </li>
            </ul>

            <Link className="plan-action" to="/create-account">
              {t("PRICING.STANDARD.ACTION")}
            </Link>
          </article>

          <article
            className="plan plan--premium"
            aria-labelledby="pricing-premium"
          >
            <span className="plan-popular">
              <span aria-hidden="true">★</span> {t("PRICING.PREMIUM.POPULAR")}
            </span>
            <div className="plan-header">
              <h2 id="pricing-premium">
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/flip-card.svg)" }}
                />
                {aboChoicePremium}
              </h2>
              <span className="plan-badge">{t("PRICING.PREMIUM.BADGE")}</span>
            </div>
            <p className="plan-description">
              {t("PRICING.PREMIUM.DESCRIPTION")}
            </p>
            <p className="plan-price">
              <strong>
                {amountPremium != null
                  ? `€ ${formatter.format(Number(amountPremium))}`
                  : ""}
              </strong>{" "}
              <span>{t("PRICING.ONE_TIME")}</span>
            </p>

            <ul className="plan-features">
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{
                    "--pricing-icon": "url(/assets/multiple-choice.svg)",
                  }}
                />
                {t("PRICING.PREMIUM.FEATURES.UNLIMITED_QUIZZES")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/repead.svg)" }}
                />
                {t("PRICING.PREMIUM.FEATURES.SPACED_REPETITION")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/hear.svg)" }}
                />
                {t("PRICING.PREMIUM.FEATURES.NATIVE_AUDIO")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/eye.svg)" }}
                />
                {t("PRICING.PREMIUM.FEATURES.MNEMONICS")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/words.svg)" }}
                />
                {t("PRICING.PREMIUM.FEATURES.OFFLINE_MODE")}
              </li>
            </ul>

            <Link
              className="main-quiz-button"
              to="/price/payment?program=premium"
            >
              {t("PRICING.PREMIUM.ACTION")}
            </Link>
          </article>

          <article className="plan plan--pro" aria-labelledby="pricing-pro">
            <div className="plan-header">
              <h2 id="pricing-pro">
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{
                    "--pricing-icon": "url(/assets/multiple-choice.svg)",
                  }}
                />
                {aboChoicePro}
              </h2>
              <span className="plan-badge">{t("PRICING.PRO.BADGE")}</span>
            </div>
            <p className="plan-description">{t("PRICING.PRO.DESCRIPTION")}</p>
            <p className="plan-price">
              <strong>
                {amountPro != null
                  ? `€ ${formatter.format(Number(amountPro))}`
                  : ""}
              </strong>{" "}
              <span>{t("PRICING.ONE_TIME")}</span>
            </p>

            <ul className="plan-features">
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{
                    "--pricing-icon": "url(/assets/multiple-choice.svg)",
                  }}
                />
                {t("PRICING.PRO.FEATURES.PREMIUM_INCLUSIONS")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/edit.svg)" }}
                />
                {t("PRICING.PRO.FEATURES.AI_STUDY_PLANS")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/flip-card.svg)" }}
                />
                {t("PRICING.PRO.FEATURES.BULK_IMPORT")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/repead.svg)" }}
                />
                {t("PRICING.PRO.FEATURES.LANGUAGE_PAIR_SWITCHING")}
              </li>
              <li>
                <span
                  aria-hidden="true"
                  className="pricing-icon"
                  style={{ "--pricing-icon": "url(/assets/hear.svg)" }}
                />
                {t("PRICING.PRO.FEATURES.PRIORITY_SUPPORT")}
              </li>
            </ul>

            <Link className="plan-action" to="/price/payment?program=pro">
              {t("PRICING.PRO.ACTION")}
            </Link>
          </article>
        </div>
      </section>
    </main>
  );
}

export default Price;
