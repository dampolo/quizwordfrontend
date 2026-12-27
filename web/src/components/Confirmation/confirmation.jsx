import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import InvalidLink from "../../quiz/auth/InvalidLink/invalid-link";
import BackButton from "../BackButton/BackButton";
import { Link, useParams, useSearchParams } from "react-router-dom";
import styles from "./confirmation.module.scss";
import { useAuth } from "../../context/auth/useAuth";

function Confirmation() {
  const { t } = useTranslation();
  const [verificationResult, setVerificationResult] = useState(null);
  const { confirmationMessage, verifyEmail, checkAuth } = useAuth();
  const { uidb64, token } = useParams();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") === "true";
  const returnToProfile = searchParams.get("returnToProfile") === "true";
  const language = searchParams.get("language");
  const languageParam = language ? `&language=${encodeURIComponent(language)}` : "";
  const loginUrl = returnToProfile
    ? `/login?returnToProfile=true${languageParam}`
    : "/login";

  const verify = useEffectEvent(async (uidb64, token) => {
    await verifyEmail(uidb64, token);
    await checkAuth();
  });

  const showVerificationError = useEffectEvent((key) => {
    toast.error(t(key));
  });

  useEffect(() => {
    if (!uidb64 || !token) return;

    let active = true;
    verify(uidb64, token).then(
      () => {
        if (active) {
          setVerificationResult({ uidb64, token, status: "verified" });
        }
      },
      (error) => {
        if (!active) return;
        if (error.status === 400) {
          setVerificationResult({ uidb64, token, status: "invalid" });
          showVerificationError("CONFIRMATION.INVALID_LINK_DESCRIPTION");
        } else {
          showVerificationError("CONFIRMATION.EMAIL_VERIFICATION_ERROR");
        }
      },
    );
    return () => {
      active = false;
    };
  }, [uidb64, token]);

  const status =
    verificationResult && verificationResult.uidb64 === uidb64 && verificationResult.token === token
      ? verificationResult.status
      : undefined;

  if (status === "invalid") return <InvalidLink />;

  let message = confirmationMessage;
  if (uidb64 && token) {
    message = status === "verified" ? "CONFIRMATION.EMAIL_VERIFIED" : "";
  }

  return (
    <main className={styles["confirmation"]}>
      <section className={styles["content"]}>
        {redirect && <BackButton to={loginUrl} label={t("CREATE_ACCOUNT.BACK_TO_LOGIN")} />}

        <div className={styles["title"]}>
          <h1 className={styles["heading"]}>{t("CONFIRMATION.TITLE")}</h1>
        </div>

        <div className={styles["description"]}>
          {message && <p>{t(message, { defaultValue: message })}</p>}

          {redirect ? (
            <>
              <Link className={styles["link"]} to="/">
                Quiz Word
              </Link>
            </>
          ) : (
            <Link className={styles["link"]} to={loginUrl}>
              {t("LOGIN.SUBMIT")}
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}

export default Confirmation;
