import { useTranslation } from "react-i18next";
import PageTitle from "../../components/PageTitle/PageTitle";
import "./price.scss";

function Price() {
  const { t } = useTranslation();
  const title = t("PRICE.TITLE");

  return (
    <main className="main-price">
      <PageTitle title={title} />
      <section className="price">
        <h1 className="title">{title}</h1>
        <p>{t("PRICE.FREE")}</p>
      </section>
    </main>
  );
}

export default Price;
