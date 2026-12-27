import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

import styles from "./change-password.module.scss";
import { useAuth } from "../../../../context/auth/useAuth";
import { toast } from "react-toastify";
import BackButton from "../../../../components/BackButton/BackButton";
import PreLoader from "../../../../components/PreLoader/PreLoader";

function ChangePassword() {
  const { t } = useTranslation();
  const { postChangePassword, setConfirmationMessage, logout } = useAuth();
  const [searchParams] = useSearchParams();
  const language = searchParams.get("language");
  const languageParam = language ? `language=${encodeURIComponent(language)}` : "";
  const profileUrl = languageParam
    ? `/my-quiz/profile?${languageParam}`
    : "/my-quiz/profile";

  const initialValues = {
    old_password: "",
    new_password: "",
    repeated_new_password: "",
  };
  const [touched, setTouched] = useState({});
  const [formValues, setFormValues] = useState(initialValues);
  const [isPasswordOldVisible, togglePasswordVisibilityOld] = useState(false);
  const [loading, setLoading] = useState(false);

  const [isPasswordTopVisible, togglePasswordVisibilityTop] = useState(false);
  const [isPasswordBottomVisible, togglePasswordVisibilityBottom] =
    useState(false);
  const [formErrors, setFormErrors] = useState({});
  const regexPassword =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%+\-/*?&])[A-Za-z\d@$!%+\-/*?&]{10,}$/;

  const isFormValid =
    formValues.new_password &&
    formValues.repeated_new_password &&
    regexPassword.test(formValues.new_password) &&
    regexPassword.test(formValues.repeated_new_password);

  const navigate = useNavigate();
  function handleBlur(e) {
    const { name, value } = e.target;

    const updatedValues = {
      ...formValues,
      [name]: value,
    };

    const newTouched = {
      ...touched,
      [name]: true,
    };

    setTouched(newTouched);
    setFormErrors(validateInput(updatedValues, newTouched));
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setFormValues({ ...formValues, [name]: value });
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    const payload = {
      old_password: formValues.old_password,
      new_password: formValues.new_password,
      repeated_new_password: formValues.repeated_new_password,
    };
    try {
      await postChangePassword(payload);

      setConfirmationMessage("CONFIRMATION.PASSWORD_CHANGED");
      toast.success(t("CONFIRMATION.PASSWORD_CHANGED"));
      logout();
      navigate(`/confirmation?returnToProfile=true${languageParam ? `&${languageParam}` : ""}`);
      setFormValues(initialValues);
    } catch (error) {
      const message =
        error.response?.repeated_new_password?.[0] || t("CHANGE_PASSWORD.ERROR");

      toast.error(message);
      setFormErrors({
        message: message,
      });
      setLoading(false);

    } finally {
      setLoading(false);
    }
  }

  function validateInput(values, touched) {
    const errors = {};

    if (touched.new_password && !regexPassword.test(values.new_password)) {
      errors.new_password = t("CREATE_ACCOUNT.PASSWORD_REQUIREMENTS");
    }

    if (
      touched.repeated_new_password &&
      values.new_password !== values.repeated_new_password
    ) {
      errors.notMatch = t("CREATE_ACCOUNT.PASSWORD_MISMATCH");
    }

    return errors;
  }

  return (
    <section className={styles["change-password-customer"]}>
      <BackButton
        className="arrow-profile"
        to={profileUrl}
        label={t("CHOOSE_LANGUAGES.BACK_TO_PROFILE")}
      />

      <div className={styles["form-title"]}>
        <h1 className={styles["form-title-name"]}>{t("PROFILE.CHANGE_PASSWORD")}</h1>
      </div>

      <form onSubmit={submit}>
        <div className={styles["input-container"]}>
          <label htmlFor="old_password">{t("CHANGE_PASSWORD.CURRENT_PASSWORD")}</label>

          <input
            name="old_password"
            id="old_password"
            className={styles["input-field"]}
            type={isPasswordOldVisible ? "text" : "password"}
            placeholder={t("CHANGE_PASSWORD.CURRENT_PASSWORD")}
            value={formValues.old_password}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="old_password"
          />

          <button
            type="button"
            className={styles["eye-button"]}
            onClick={() => togglePasswordVisibilityOld((prev) => !prev)}
          >
            <img
              width={24}
              height={24}
              className="pwd-eye"
              src={
                isPasswordOldVisible ? "/assets/eye.svg" : "/assets/eye-off.svg"
              }
              alt={t(isPasswordOldVisible ? "LOGIN.HIDE_PASSWORD" : "LOGIN.SHOW_PASSWORD")}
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

          <div className="warn-txt">{formErrors.old_password}</div>
        </div>

        <div className={styles["input-container"]}>
          <label htmlFor="new_password">{t("CHANGE_PASSWORD.NEW_PASSWORD")}</label>

          <input
            name="new_password"
            id="new_password"
            className={styles["input-field"]}
            type={isPasswordTopVisible ? "text" : "password"}
            placeholder={t("CHANGE_PASSWORD.NEW_PASSWORD")}
            value={formValues.new_password}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="new_password"
          />

          <button
            type="button"
            className={styles["eye-button"]}
            onClick={() => togglePasswordVisibilityTop((prev) => !prev)}
          >
            <img
              width={24}
              height={24}
              className="pwd-eye"
              src={
                isPasswordTopVisible ? "/assets/eye.svg" : "/assets/eye-off.svg"
              }
              alt={t(isPasswordTopVisible ? "LOGIN.HIDE_PASSWORD" : "LOGIN.SHOW_PASSWORD")}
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

          <div className="warn-txt">{formErrors.new_password}</div>
        </div>

        <div className={styles["input-container"]}>
          <label htmlFor="repeated_new_password">
            {t("CHANGE_PASSWORD.REPEAT_NEW_PASSWORD")}
          </label>

          <input
            name="repeated_new_password"
            id="repeated_new_password"
            className={styles["input-field"]}
            type={isPasswordBottomVisible ? "text" : "password"}
            placeholder={t("CHANGE_PASSWORD.REPEAT_NEW_PASSWORD")}
            value={formValues.repeated_new_password}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="repeated_new_password"
          />

          <button
            type="button"
            className={styles["eye-button"]}
            onClick={() => togglePasswordVisibilityBottom((prev) => !prev)}
          >
            <img
              width={24}
              height={24}
              className="pwd-eye"
              src={
                isPasswordBottomVisible
                  ? "/assets/eye.svg"
                  : "/assets/eye-off.svg"
              }
              alt={t(isPasswordBottomVisible ? "LOGIN.HIDE_PASSWORD" : "LOGIN.SHOW_PASSWORD")}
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
        </div>

        <div className="warn-txt">{formErrors.notMatch}</div>

        {loading ? <PreLoader label={t("LOGIN.LOADING")} /> : <></>}

        <div className={styles["btn-container"]}>
          <button
            type="submit"
            className="main-quiz-button"
            disabled={!isFormValid || loading}
          >
            {t("PROFILE.CHANGE_PASSWORD")}
          </button>
        </div>
      </form>
    </section>
  );
}

export default ChangePassword;
