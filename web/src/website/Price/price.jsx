import { useTranslation } from "react-i18next";
import PageTitle from "../../components/PageTitle/PageTitle";
import "./price.scss";
import { useAuth } from "@quizword/shared/auth/useAuth";

function Price() {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const title = t("PRICE.TITLE");

  return (
    <main className="main-price">
      <PageTitle title={title} />
      <section className="price">
        <h1 className="title">{title}</h1>
        {user | profile && user.is_superuser === true || profile.is_superuser === true && <p>{t("PRICE.FREE")}</p>}
      </section>
    </main>
  );
}

export default Price;
