import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import styles from "./change-username.module.scss";
import { useAuth } from "../../../../context/auth/useAuth";
import BackButton from "../../../../components/BackButton/BackButton";
import PreLoader from "../../../../components/PreLoader/PreLoader";

function ChangeUsername() {
  const { t } = useTranslation();
  const initialValues = { username: "" };
  const [formValues, setFormValues] = useState(initialValues);
  const [formErrors, setFormErrors] = useState({});
  const { patchChangeUsername } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const language = searchParams.get("language");
  const profileUrl = language
    ? `/my-quiz/profile?language=${encodeURIComponent(language)}`
    : "/my-quiz/profile";
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormValues({ ...formValues, [name]: value });
  }

  async function changeUsername(e) {
    setLoading(true);

    e.preventDefault();

    const errors = validate(formValues);

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      setLoading(false);
      return;
    }

    const payload = {
      username: formValues.username,
    };

    try {
      await patchChangeUsername(payload);
      toast.success(t("CHANGE_USERNAME.SAVED"));

      navigate(profileUrl);
    } catch (err) {
      const message = err.response?.username?.[0] || t("CHANGE_USERNAME.ERROR");

      toast.error(message);
      setFormErrors({ username: message });
    }
    setLoading(false);
  }

  function validate(values) {
    const errors = {};

    const regexUsername = /^\S{4,10}$/;
    if (!values.username || !regexUsername.test(values.username)) {
      errors.username = t("CHANGE_USERNAME.FORMAT_ERROR");
    }

    return errors;
  }

  return (
    <section className={styles["change-username"]}>
      <BackButton
        className="arrow-profile"
        to={profileUrl}
        label={t("CHOOSE_LANGUAGES.BACK_TO_PROFILE")}
      />

      <div className={styles["form-title"]}>
        <h1 className={styles["form-title-name"]}>{t("PROFILE.CHANGE_USERNAME")}</h1>
      </div>

      <p className={styles["description"]}>
        {t("CHANGE_USERNAME.DESCRIPTION")}
      </p>

      <form onSubmit={changeUsername} noValidate>
        <div className={styles["input-container"]}>
          <label htmlFor="username">{t("CHANGE_USERNAME.NEW_USERNAME")}</label>
          <input
            className={styles["input-field"]}
            type="text"
            name="username"
            placeholder={t("CHANGE_USERNAME.PLACEHOLDER")}
            autoComplete="username"
            value={formValues.username}
            onChange={handleChange}
          />

          <div className={styles["input-icon"]}>
            <img
              width="24"
              height="24"
              aria-hidden="true"
              src="/assets/username.svg"
              alt=""
            />
          </div>

          <div className="warn-txt">{formErrors.username}</div>
        </div>

        {loading ? <PreLoader label={t("LOGIN.LOADING")} /> : <></>}

        <div className={styles["btn-container"]}>
          <button
            className="main-quiz-button"
            type="submit"
            disabled={
              formValues.username.length < 4 || formValues.username.length > 10 || /\s/.test(formValues.username)
            }
          >
            {t("BUTTONS.CHANGE")}
          </button>
        </div>
      </form>
    </section>
  );
}

export default ChangeUsername;
