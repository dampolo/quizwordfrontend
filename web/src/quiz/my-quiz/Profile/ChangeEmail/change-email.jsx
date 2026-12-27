import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import styles from "./change-email.module.scss";
import { useAuth } from "../../../../context/auth/useAuth";
import BackButton from "../../../../components/BackButton/BackButton";
import PreLoader from "../../../../components/PreLoader/PreLoader";

function ChangeEmail() {
  const { t } = useTranslation();
  const initialValues = { email: "", password: "" };
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [formValues, setFormValues] = useState(initialValues);
  const [formErrors, setFormErrors] = useState({});
  const { postChangeEmail, loading, setConfirmationMessage, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const language = searchParams.get("language");
  const languageParam = language ? `language=${encodeURIComponent(language)}` : "";
  const profileUrl = languageParam
    ? `/my-quiz/profile?${languageParam}`
    : "/my-quiz/profile";

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormValues({ ...formValues, [name]: value });    
  };

  async function changeEmail(e) {
    e.preventDefault();

    const errors = validate(formValues);
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload = {
      new_email: formValues.new_email,
      password: formValues.password,

    }

    try {
      await postChangeEmail(payload);
      setConfirmationMessage("CONFIRMATION.EMAIL_CHANGED");
      navigate(`/confirmation?returnToProfile=true${languageParam ? `&${languageParam}` : ""}`);
      await logout()
    } catch (err) {
      const message =
        err.response?.new_email?.[0] ||
        err.response?.password?.[0] ||
        err.response?.detail?.[0] ||
        t("CHANGE_EMAIL.ERROR");

      toast.error(message);
      setFormErrors({
        message: message,
      });
    }
  }

  const validate = (values) => {
    const errors = {};

    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

    const regexPassword =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%+\-/*?&])[A-Za-z\d@$!%+\-/*?&]{10,}$/;

    if (!values.new_email || !regexEmail.test(values.new_email)) {
      errors.email = t("LOGIN.INVALID_EMAIL");
    }

    if (!values.password || !regexPassword.test(values.password)) {
      errors.password = t("LOGIN.INVALID_PASSWORD");
    }

    return errors;
  };

  return (
    <section className={styles["change-email-customer"]}>
      <BackButton
        className="arrow-profile"
        to={profileUrl}
        label={t("CHOOSE_LANGUAGES.BACK_TO_PROFILE")}
      />

      <div className={styles["form-title"]}>
        <h1 className={styles["form-title-name"]}>{t("PROFILE.CHANGE_EMAIL")}</h1>
      </div>

      <p className={styles["description"]}>
        {t("CHANGE_EMAIL.DESCRIPTION")}
      </p>

      <form onSubmit={changeEmail}>
        <div className={styles["input-container"]}>
          <label htmlFor="new_email">{t("CHANGE_EMAIL.NEW_EMAIL")}</label>
          <input
            className={styles["input-field"]}
            type="new_email"
            name="new_email"
            placeholder={t("LOGIN.EMAIL_PLACEHOLDER")}
            autoComplete="new_email"
            value={formValues.new_email}
            onChange={handleChange}
          />

          <div className={styles["input-icon"]}>
            <img
              width="24"
              height="24"
              aria-hidden="true"
              src="/assets/mail-icon-input-field.svg"
              alt=""
            />
          </div>

          <div className="warn-txt">{formErrors.email}</div>
        </div>

        <div className={styles["input-container"]}>
          <label htmlFor="password">{t("LOGIN.PASSWORD")}</label>
          <input
            autoComplete="current-password"
            className={styles["input-field"]}
            type={isPasswordVisible ? "text" : "password"}
            name="password"
            placeholder={t("LOGIN.PASSWORD")}
            value={formValues.password}
            onChange={handleChange}
          />

          <button
            type="button"
            className={styles["eye-button"]}
            onClick={() => setIsPasswordVisible((prev) => !prev)}
          >
            <img
              width={24}
              height={24}
              className="pwd-eye"
              src={
                isPasswordVisible ? "/assets/eye.svg" : "/assets/eye-off.svg"
              }
              alt={t(isPasswordVisible ? "LOGIN.HIDE_PASSWORD" : "LOGIN.SHOW_PASSWORD")}
            />
          </button>

          <div className={styles["input-icon"]}>
            <img
              width={24}
              height={24}
              aria-hidden="true"
              src="/assets/pwd-lock-icon-input-field.svg"
              alt=""
            />
          </div>

          <div className={`warn-txt ${styles["warn-txt-hight"]}`}>
            {formErrors.password || formErrors.message}
          </div>
        </div>

        {loading ? <PreLoader label={t("LOGIN.LOADING")} /> : <></>}

        <div className={styles["btn-container"]}>
          <button className="main-quiz-button" type="submit" disabled={loading}>
            {t("BUTTONS.CHANGE")}
          </button>
        </div>
      </form>
    </section>
  );
}

export default ChangeEmail;
