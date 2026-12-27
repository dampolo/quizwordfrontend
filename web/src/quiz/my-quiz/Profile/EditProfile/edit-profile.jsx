import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";

import styles from "./edit-profile.module.scss";
import { useAuth } from "../../../../context/auth/useAuth";
import BackButton from "../../../../components/BackButton/BackButton";
import PreLoader from "../../../../components/PreLoader/PreLoader";
import { toast } from "react-toastify";

function InfoRow({
  label,
  value,
  name,
  type = "text",
  options,
  onChange,
  isReadOnly = false,
  error,
}) {
  const renderValue = () => {
    if (typeof value === "boolean") {
      return value ? "✅" : "❌";
    }

    return value || "-";
  };

  return (
    <div className={styles["edit-profile__single"]}>
      <div className={styles["edit-profile__row"]}>
        {isReadOnly ? (
          <span className={styles["edit-profile__label"]}>{label}</span>
        ) : (
          <label htmlFor={name} className={styles["edit-profile__label"]}>
            {label}
          </label>
        )}

        {isReadOnly ? (
          <span className={styles["edit-profile__value"]}>{renderValue()}</span>
        ) : type === "checkbox" ? (
          <input
            id={name}
            name={name}
            type="checkbox"
            checked={Boolean(value)}
            onChange={onChange}
            className={styles["edit-profile__checkbox"]}
          />
        ) : type === "select" ? (
          <select
            id={name}
            name={name}
            value={value ?? ""}
            onChange={onChange}
            className={styles["input-select"]}
          >
            {options.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        ) : (
          <input
            id={name}
            name={name}
            type={type}
            value={value ?? ""}
            onChange={onChange}
            className={styles["input-field"]}
          />
        )}
      </div>
      {error && <p className={`warn-txt ${styles["warn-profile"]}`}>{error}</p>}
    </div>
  );
}

function EditProfile() {
  const { t, i18n } = useTranslation();
  const { profile, updateProfile } = useAuth();
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const checkoutProgram = useLocation().state?.checkoutProgram;
  const [searchParams] = useSearchParams();
  const language = searchParams.get("language");
  const profileUrl = language
    ? `/my-quiz/profile?language=${encodeURIComponent(language)}`
    : "/my-quiz/profile";

  const [form, setForm] = useState({
    id: "",
    title: "",
    username: "",
    first_name: "",
    last_name: "",
    phone: "",
    street: "",
    street_number: "",
    city: "",
    country: "",
    postcode: "",
    has_subscription: "",
    description: "",
    is_active: "",
  });

  useEffect(() => {
    if (profile) {
      setForm({
        id: profile.id,
        title: profile.title || "",
        username: profile.username,
        first_name: profile.first_name || "",
        last_name: profile.last_name || "",
        phone: profile.phone || "",
        street: profile.street || "",
        street_number: profile.street_number || "",
        city: profile.city || "",
        country: profile.country || "",
        postcode: profile.postcode || "",
        has_subscription: profile.has_subscription,
        description: profile.description || "",
        is_active: profile.is_active,
      });
    }
  }, [profile]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setErrors({});
      await updateProfile(form);
      toast.success(t("EDIT_PROFILE.SAVED"));

      if (checkoutProgram) {
        navigate(`/price/payment?${new URLSearchParams({ program: checkoutProgram })}`, {
          replace: true,
        });
        return;
      }

      navigate(profileUrl);
    } catch (error) {
      toast.error(t("EDIT_PROFILE.SAVE_ERROR"));
      if (error.response?.data) {
        setErrors(error.response.data);
      } else {
        console.error(error);
      }
    }
  }

  if (!profile) {
    return (
      <div className="show-container ">
        <PreLoader label={t("LOGIN.LOADING")} />
      </div>
    );
  }

  return (
    <div className={styles["edit-profile"]}>
      <h1 className={styles["title"]}>{t("EDIT_PROFILE.TITLE")}</h1>

      <form className={styles["edit-profile__card"]} onSubmit={handleSubmit}>
        <BackButton to={profileUrl} label={t("MOBILE.GO_BACK")} />
        <InfoRow
          label={t("PROFILE.CUSTOMER_NUMBER")}
          value={profile.customer_number}
          isReadOnly
        />

        <InfoRow
          label={t("PROFILE.USERNAME")}
          value={profile.username}
          isReadOnly
        />

        <InfoRow
          label={t("PROFILE.SALUTATION")}
          name="title"
          type="select"
          options={[
            { value: "Herr", label: t("EDIT_PROFILE.SALUTATIONS.MR") },
            { value: "Frau", label: t("EDIT_PROFILE.SALUTATIONS.MS") },
            { value: "Divers", label: t("EDIT_PROFILE.SALUTATIONS.OTHER") },
          ]}
          value={form.title}
          onChange={handleChange}
        />

        <InfoRow
          label={t("PROFILE.FIRST_NAME")}
          name="first_name"
          value={form.first_name}
          onChange={handleChange}
        />

        <InfoRow
          label={t("PROFILE.LAST_NAME")}
          name="last_name"
          value={form.last_name}
          onChange={handleChange}
        />

        <InfoRow
          label={t("PROFILE.PHONE")}
          name="phone"
          value={form.phone}
          onChange={handleChange}
        />

        <InfoRow
          label={t("PROFILE.STREET")}
          name="street"
          value={form.street}
          onChange={handleChange}
        />

        <InfoRow
          label={t("PROFILE.STREET_NUMBER")}
          name="street_number"
          value={form.street_number}
          onChange={handleChange}
        />

        <InfoRow
          label={t("PROFILE.CITY")}
          name="city"
          value={form.city}
          onChange={handleChange}
        />
        <InfoRow
          label={t("PROFILE.COUNTRY")}
          name="country"
          value={form.country}
          onChange={handleChange}
        />

        <InfoRow
          label={t("PROFILE.POSTAL_CODE")}
          name="postcode"
          value={form.postcode}
          onChange={handleChange}
          error={errors.postcode?.[0] && t("EDIT_PROFILE.INVALID_POSTCODE")}
        />

        <InfoRow
          label={t("PROFILE.SUBSCRIPTION")}
          name="has_subscription"
          type="checkbox"
          value={form.has_subscription}
          onChange={handleChange}
        />

        <div className={styles["edit-profile__row"]}>
          <label htmlFor="description" className={styles["edit-profile__label"]}>
            {t("PROFILE.DESCRIPTION")}
          </label>

          <textarea
            className={styles["edit-profile__textarea"]}
            id="description"
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={4}
          />
        </div>

        <InfoRow
          label={t("PROFILE.ACTIVE")}
          name="is_active"
          type="checkbox"
          value={form.is_active}
          isReadOnly
        />

        <InfoRow
          label={t("PROFILE.CREATED")}
          value={
            profile.created_at
              ? new Date(profile.created_at).toLocaleDateString(i18n.resolvedLanguage)
              : "-"
          }
          isReadOnly
        />      
        <div className="action-buttons">
          <Link to={profileUrl} className="main-quiz-button-cancel">
            {t("MOBILE.GO_BACK")}
          </Link>
          <button type="submit" className="main-quiz-button">
            {t("BUTTONS.SAVE")}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditProfile;
