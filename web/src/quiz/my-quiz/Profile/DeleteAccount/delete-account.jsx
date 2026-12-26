import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import styles from "./delete-account.module.scss";
import { useAuth } from "../../../../context/auth/useAuth";
import BackButton from "../../../../components/BackButton/BackButton";
import PreLoader from "../../../../components/PreLoader/PreLoader";

function DeleteAccount() {
  const { t } = useTranslation();
  const initialValues = { password: "" };
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [formValues, setFormValues] = useState(initialValues);
  const [formErrors, setFormErrors] = useState({});
  const { profile, setConfirmationMessage, deleteAccount, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormValues({ ...formValues, [name]: value });
  };

  async function handleDeleteAccount(e) {
    e.preventDefault();
    setLoading(true);

    const errors = validate(formValues);
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      setLoading(false);
      return;
    }

    const payload = {
      password: formValues.password,
    };

    try {
      await deleteAccount(payload);
      setConfirmationMessage("CONFIRMATION.ACCOUNT_DELETED");
      logout();
      navigate("/confirmation?redirect=true");
    } catch (err) {
      let errorKey = "DELETE_ACCOUNT.ERROR";
      if (err?.password) {
        errorKey = "LOGIN.INVALID_PASSWORD";
        setFormErrors({ password: errorKey });
      } else if (profile?.is_superuser && err?.detail) {
        errorKey = "DELETE_ACCOUNT.SUPERUSER_ERROR";
      }

      toast.error(t(errorKey));
    }
    setLoading(false);
  }

  const validate = (values) => {
    const errors = {};

    const regexPassword =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%+\-/*?&])[A-Za-z\d@$!%+\-/*?&]{10,}$/;

    if (!values.password || !regexPassword.test(values.password)) {
      errors.password = "LOGIN.INVALID_PASSWORD";
    }

    return errors;
  };

  return (
    <section className={styles["delete-account"]}>
      <BackButton
        className="arrow-profile"
        to="/my-quiz/profile/"
        label={t("CHOOSE_LANGUAGES.BACK_TO_PROFILE")}
      />

      <div className={styles["form-title"]}>
        <h1 className={styles["form-title-name"]}>{t("PROFILE.DELETE_ACCOUNT")}</h1>
      </div>

      <p className={styles["description"]}>
        {t("DELETE_ACCOUNT.PASSWORD_PROMPT")}
      </p>
      <p className={styles["description"]}>
        {t("DELETE_ACCOUNT.IRREVERSIBLE")}
      </p>

      <form onSubmit={handleDeleteAccount}>
        <div className={styles["input-container"]}>
          <label htmlFor="password">{t("LOGIN.PASSWORD")}</label>
          <input
            autoComplete="current-password"
            className={styles["input-field"]}
            type={isPasswordVisible ? "text" : "password"}
            id="password"
            name="password"
            placeholder={t("LOGIN.PASSWORD")}
            value={formValues.password}
            onChange={handleChange}
          />

          <button
            type="button"
            className={styles["eye-button"]}
            aria-label={t(isPasswordVisible ? "LOGIN.HIDE_PASSWORD" : "LOGIN.SHOW_PASSWORD")}
            onClick={() => setIsPasswordVisible((prev) => !prev)}
          >
            <img
              width={24}
              height={24}
              className="pwd-eye"
              src={
                isPasswordVisible ? "/assets/eye.svg" : "/assets/eye-off.svg"
              }
              alt=""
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
            {formErrors.password && t(formErrors.password)}
          </div>
        </div>

        {loading && <PreLoader label={t("LOGIN.LOADING")} />}

        <div className={styles["btn-container"]}>
          <button
            type="submit"
            className={`main-quiz-button ${styles["delete-btn"]}`}
            disabled={loading}
          >
            {t("PROFILE.DELETE_ACCOUNT")}
          </button>
        </div>
      </form>
    </section>
  );
}

export default DeleteAccount;
