import { Link } from "react-router-dom";
import "./header.scss";
import { useState } from "react";
import Logo from "../Logo/logo";
import { HashLink } from "react-router-hash-link";
import { useTranslation } from "react-i18next";
import { homePages } from "../../i18n/home-pages";

function Header() {
  const [active, setActive] = useState("");
  const { t, i18n } = useTranslation();
  const homePath = homePages[i18n.resolvedLanguage ?? "en"].path;

  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function openMenu() {
    setIsMenuOpen((wasOpen) => !wasOpen);
  }


  function closeMenu() {
    setIsMenuOpen(false);
  }


  function handleHeaderBlur(event) {
    const nextTarget = event.relatedTarget;

    if (isMenuOpen && nextTarget && !event.currentTarget.contains(nextTarget)) {
      closeMenu();
    }
  }


  function selectLink(section) {
    setActive(section);
    closeMenu();
  }

  return (
    <header className={`navbar${isMenuOpen ? " pos-fix" : ""}`} onBlur={handleHeaderBlur}>
      <div className="navbar__container">
        {/* Logo */}
        <Link to={homePath} className="navbar__logo" onClick={closeMenu}>
          <Logo />
        </Link>

        <button
          onClick={openMenu}
          className={`hamburger hamburger--spring${isMenuOpen ? " is-active pos-fix" : ""}`}
          type="button"
          aria-label={isMenuOpen ? "Schließe das Menu" : "Öffne das Menu"}
          aria-controls="public-navigation"
          aria-expanded={isMenuOpen}
        >
          <span className="hamburger-box">
            <span className="hamburger-inner" />
          </span>
        </button>

        {/* Navigation */}
        <nav
          id="public-navigation"
          className={`navbar__menu${isMenuOpen ? " show-menu" : ""}`}
        >
          <HashLink
            smooth
            to={`${homePath}#how-it-works`}
            className={
              active === "how-it-works"
                ? "navbar__link navbar__link--active"
                : "navbar__link"
            }
            onClick={() => selectLink("how-it-works")}
          >
            {t("HEADER.HOW_IT_WORKS")}
          </HashLink>

          <HashLink
            smooth
            to={`${homePath}#how-to-use-it`}
            className={
              active === "how-to-use-it"
                ? "navbar__link navbar__link--active"
                : "navbar__link"
            }
            onClick={() => selectLink("how-to-use-it")}
          >
            {t("HEADER.HOW_TO_USE_IT")}
          </HashLink>

          <HashLink
            to={`${homePath}#success-stories`}
            className={
              active === "success-stories"
                ? "navbar__link navbar__link--active"
                : "navbar__link"
            }
            onClick={() => selectLink("success-stories")}
          >
            {t("HEADER.SUCCESS")}
          </HashLink>
          <Link
            to="/price"
            className={
              active === "price"
                ? "navbar__link navbar__link--active"
                : "navbar__link"
            }
            onClick={() => selectLink("price")}
          >
            {t("HEADER.PRICE")}
          </Link>

          {/* Actions */}
          <Link className="navbar__login" to="/login" onClick={closeMenu}>
            Login
          </Link>

          <Link className="navbar__button" to="/create-account" onClick={closeMenu}>
            Get Started
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default Header;
