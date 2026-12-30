import { Outlet, useLocation } from "react-router-dom";
import Header from "../components/Header/header";
import Footer from "../components/Footer/footer";
import "./PublicLayout.scss";
import { useTranslation } from "react-i18next";
import { siteLanguageKey } from "../i18n/i18n";
import { getHomeLanguage, homePages } from "../i18n/home-pages";

function PublicLayout() {
  const { i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  const { pathname, search, hash } = useLocation();

  function changeLanguage(nextLanguage) {
    localStorage.setItem(siteLanguageKey, nextLanguage);
    if (getHomeLanguage(pathname)) {
      window.location.assign(homePages[nextLanguage].path + search + hash);
      return;
    }

    i18n.changeLanguage(nextLanguage);
  }

  return (
    <>
      <Header />
      <Outlet />
      <Footer language={language} onLanguageChange={changeLanguage} />
    </>
  );
}

export default PublicLayout;
