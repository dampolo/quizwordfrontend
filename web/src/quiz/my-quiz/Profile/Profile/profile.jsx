import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../../../context/auth/useAuth";
import useVocabulary from "../../../../context/vocabulary/useVocabulary";
import styles from "./profile.module.scss";
import EditButton from "../../../../components/EditButton/EditButton";
import BackButton from "../../../../components/BackButton/BackButton";
import PreLoader from "../../../../components/PreLoader/PreLoader";
import { useEffect } from "react";

function getLanguageName(language, languageNames) {
  const code = language?.language_code?.trim().replaceAll("_", "-");
  if (!code) return language?.language_name;

  try {
    return languageNames.of(code) ?? language.language_name;
  } catch {
    return language.language_name;
  }
}

function InfoRow({ label, value, type }) {
  function renderValue() {
    if (typeof value === "boolean") {
      return value ? "✅" : "❌";
    }

    if (type === "password") {
      return "*".repeat(10);
    }

    return value || "-";
  }

  return (
    <div className={styles["profile-user__row"]}>
      <span className={styles["profile-user__label"]}>{label}</span>
      <span className={styles["profile-user__value"]}>{renderValue()}</span>
    </div>
  );
}

function Profile() {
  const { t, i18n } = useTranslation();
  const { user, profile, getProfile } = useAuth();
  const { userLanguages, nativeLanguage } = useVocabulary();
  const [searchParams] = useSearchParams();
  const language = searchParams.get("language");
  const languageParam = language ? `language=${encodeURIComponent(language)}` : "";
  const languageSearch = languageParam ? `?${languageParam}` : "";

  const locale = i18n.resolvedLanguage;

  useEffect(() => {
    getProfile();
  }, []);

  if (!profile) {
    return (
      <div className="show-container ">
        <PreLoader label={t("LOGIN.LOADING")} />
      </div>
    );
  }

  const languageNames = new Intl.DisplayNames(locale, {
    type: "language",
    fallback: "none",
  });

  return (
    <div className={styles["profile-user"]}>
      {user && user.is_email_verified === false && (
        <>
          <p>{t("VERIFY_EMAIL_REQUIRED.DESCRIPTION")}</p>
          <Link className={styles["link"]} to="/resend-new-link">
            {t("VERIFY_EMAIL_REQUIRED.RESEND_LINK")}
          </Link>
        </>
      )}
      <BackButton to={`/my-quiz/all-words?${searchParams}`} label={t("MOBILE.GO_BACK")} />
      <h1 className={styles["title"]}>{t("PROFILE.TITLE")}</h1>

      {/* IMAGE */}
      <h2 className={styles["features-title"]}>{t("PROFILE.PHOTO")}</h2>
      <div className={styles["profile-user__card"]}>
        <img
          className={styles["profile-user__avatar"]}
          width={100}
          height={100}
          src={profile?.image || "/assets/profile.svg"}
          alt={
            profile.username
              ? t("PROFILE.PHOTO_ALT", { username: profile.username })
              : t("PROFILE.PHOTO")
          }
        />
        <EditButton
          to={`/my-quiz/change-profile-image${languageSearch}`}
          className={styles["edit-button"]}
        />
      </div>
      {/* IMAGE Ende */}

      <h2 className={styles["features-title"]}>{t("PROFILE.PERSONAL_DETAILS")}</h2>
      <div className={styles["profile-user__card"]}>
        <InfoRow label={t("PROFILE.CUSTOMER_NUMBER")} value={profile.customer_number} />

        <InfoRow label={t("PROFILE.SALUTATION")} value={profile.title} />

        <InfoRow label={t("PROFILE.FIRST_NAME")} value={profile.first_name} />

        <InfoRow label={t("PROFILE.LAST_NAME")} value={profile.last_name} />

        <InfoRow label={t("PROFILE.PHONE")} value={profile.phone} />

        <InfoRow label={t("PROFILE.STREET")} value={profile.street} />

        <InfoRow label={t("PROFILE.STREET_NUMBER")} value={profile.street_number} />

        <InfoRow label={t("PROFILE.CITY")} value={profile.city} />

        <InfoRow label={t("PROFILE.COUNTRY")} value={profile.country} />

        <InfoRow label={t("PROFILE.POSTAL_CODE")} value={profile.postcode} />

        <InfoRow label={t("PROFILE.SUBSCRIPTION")} value={profile.has_subscription} />

        <InfoRow label={t("PROFILE.DESCRIPTION")} value={profile.description} />

        <InfoRow label={t("PROFILE.ACTIVE")} value={profile.is_active} />

        <InfoRow
          label={t("PROFILE.CREATED")}
          value={
            profile.created_at
              ? new Date(profile.created_at).toLocaleDateString(locale)
              : "-"
          }
        />
        <EditButton
          to={`/my-quiz/edit-profile${languageSearch}`}
          className={styles["edit-button"]}
        />
      </div>

      <h2 className={styles["features-title"]}>{t("PROFILE.CHANGE_USERNAME")}</h2>
      <div className={styles["profile-user__card"]}>
        <InfoRow label={t("PROFILE.USERNAME")} value={profile.username} />
        <EditButton
          to={`/my-quiz/change-username${languageSearch}`}
          className={styles["edit-button"]}
        />
      </div>

      <h2 className={styles["features-title"]}>{t("PROFILE.CHANGE_EMAIL")}</h2>
      <div className={styles["profile-user__card"]}>
        <InfoRow label={`${t("LOGIN.EMAIL")}:`} value={profile.email} />
        <EditButton
          to={`/my-quiz/change-email${languageSearch}`}
          className={styles["edit-button"]}
        />
      </div>

      <h2 className={styles["features-title"]}>{t("PROFILE.CHANGE_PASSWORD")}</h2>
      <div className={styles["profile-user__card"]}>
        <InfoRow
          label={`${t("LOGIN.PASSWORD")}:`}
          value={profile.password}
          type="password"
        />
        <EditButton
          to={`/my-quiz/change-password${languageSearch}`}
          className={styles["edit-button"]}
        />
      </div>

      <h2 className={styles["features-title"]}>{t("PROFILE.LANGUAGES")}</h2>
      <div className={styles["profile-user__card"]}>
        <div className={styles["profile-user__row"]}>
          <span className={styles["profile-user__label"]}>
            {t("PROFILE.NATIVE_LANGUAGE")}
          </span>
          <span className={styles["profile-user__value"]}>
            {getLanguageName(nativeLanguage, languageNames)}
          </span>
        </div>

        <div className={styles["profile-user__row"]}>
          <span className={styles["profile-user__label"]}>
            {t("PROFILE.LEARNING_LANGUAGES")}
          </span>
          <ul>
            {userLanguages.map((lang) => (
              <li className={styles["profile-user__value"]} key={lang.id}>
                {getLanguageName(lang, languageNames)}
              </li>
            ))}
          </ul>
        </div>
        <EditButton
          to={`/my-quiz/edit-languages?redirect=true${languageParam ? `&${languageParam}` : ""}`}
          className={styles["edit-button"]}
        />
      </div>

      {user?.auth_provider === "email" && (
        <>
          <h2 className={styles["features-title"]}>{t("PROFILE.SIGN_IN")}</h2>
          <div className={styles["profile-user__card"]}>
            <p>{t("PROFILE.SIGNED_IN_WITH_EMAIL", { email: profile.email })}</p>
          </div>
        </>
      )}

      <h2 className={styles["features-title"]}>{t("PROFILE.DELETE_ACCOUNT")}</h2>
      <div className={styles["profile-user__card"]}>
        <p>{t("PROFILE.DELETE_ACCOUNT_DESCRIPTION")}</p>
        <Link
          to="/my-quiz/delete-account"
          className={`main-quiz-button ${styles["delete-btn"]}`}
        >
          {t("PROFILE.DELETE_ACCOUNT")}
        </Link>
      </div>
    </div>
  );
}

export default Profile;
