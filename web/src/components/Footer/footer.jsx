import { useTranslation } from "react-i18next";
import { languageNames } from "@quizword/shared/i18n";
import { getHomeMetadata } from "../../i18n/home-pages";
import "./footer.scss";

import { Link } from "react-router-dom";

function Footer({ language, onLanguageChange }) {
  const currentDate = new Date().getFullYear();
  const { t } = useTranslation();

  async function handleShare() {
    const shareData = {
      title: "Quiz Word",
      text: t("MOBILE.SHARE_TEXT"),
      url: getHomeMetadata(language ?? "en").url,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        alert(t("MOBILE.LINK_COPIED"));
      }
    } catch (error) {
      console.error("Sharing failed:", error);
    }
  }

  return (
    <footer className="footer">
      <div className="footer__container">
        {/* Left Side */}
        <div className="footer__brand">
          <h2 className="footer__logo">Quiz Word</h2>

          <p className="footer__copyright">
            © {currentDate} Quiz Word. {t("FOOTER.DESCRIPTION")}
          </p>
        </div>

        {/* Center Links */}
        <nav className="footer__links">
          <Link to="/imprint" className="footer__link" target="blank">
            {t("FOOTER.IMPRINT")}
          </Link>

          <Link to="/privacy-policy" className="footer__link" target="blank">
            {t("FOOTER.PRIVACY_POLICY")}
          </Link>

          <Link to="/help-desk" className="footer__link">
            {t("FOOTER.FAQ")}
          </Link>

          <Link to="/contact" className="footer__link">
            {t("FOOTER.CONTACT")}
          </Link>
          <Link to="/price" className="footer__link">
            {t("FOOTER.PRICE")}
          </Link>
          <Link to="/contract-withdrawal" className="footer__link">
            Vertrag widerrufen
          </Link>
        </nav>

        {onLanguageChange && (
          <label>
            {t("MOBILE.LANGUAGE")}

            <select
              value={language}
              onChange={(event) => onLanguageChange(event.target.value)}
            >
              {Object.entries(languageNames).map(([code, name]) => (
                <option key={code} value={code} lang={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* Right Icons */}
        <div className="footer__socials">
          <button
            type="button"
            onClick={handleShare}
            className="footer__social"
          >
            <img width={24} height={24} src="/assets/share.svg" alt={t("MOBILE.SHARE")} />
          </button>

          <a href="mailto:support@quiz-word.com" className="footer__social">
            <img width={24} height={24} src="/assets/mail.svg" alt={t("MOBILE.EMAIL")} />
          </a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
