import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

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
            <option value="Herr">Herr</option>
            <option value="Frau">Frau</option>
            <option value="Divers">Divers</option>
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
  const { profile, updateProfile } = useAuth();
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const checkoutProgram = useLocation().state?.checkoutProgram;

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
      toast.success("Dein Profil wurde aktualisiert!");

      if (checkoutProgram) {
        navigate(`/price/payment?${new URLSearchParams({ program: checkoutProgram })}`, {
          replace: true,
        });
        return;
      }
      navigate("/my-quiz/profile");
    } catch (error) {
      if (error.response?.data) {
        toast.error("Verusche noch einmal!");
        setErrors(error.response.data);
      } else {
        console.error(error);
      }
    }
  }

  if (!profile) {
    return (
      <div className="show-container ">
        <PreLoader />
      </div>
    );
  }

  return (
    <div className={styles["edit-profile"]}>
      <h1 className={styles["title"]}>Edit Profil</h1>

      <form className={styles["edit-profile__card"]} onSubmit={handleSubmit}>
        <BackButton to="/my-quiz/profile/" />
        <InfoRow
          label="Customer Number:"
          value={profile.customer_number}
          isReadOnly
        />

        <InfoRow 
          label="User name:" 
          value={profile.username} 
          isReadOnly 
        />

        <InfoRow
          label="Title:"
          name="title"
          type="select"
          value={form.title}
          onChange={handleChange}
        />

        <InfoRow
          label="First Name:"
          name="first_name"
          value={form.first_name}
          onChange={handleChange}
        />

        <InfoRow
          label="Last Name:"
          name="last_name"
          value={form.last_name}
          onChange={handleChange}
        />

        <InfoRow
          label="Phone:"
          name="phone"
          value={form.phone}
          onChange={handleChange}
        />

        <InfoRow
          label="Street:"
          name="street"
          value={form.street}
          onChange={handleChange}
        />

        <InfoRow
          label="Street Number:"
          name="street_number"
          value={form.street_number}
          onChange={handleChange}
        />

        <InfoRow
          label="City:"
          name="city"
          value={form.city}
          onChange={handleChange}
        />
        <InfoRow
          label="Country:"
          name="country"
          value={form.country}
          onChange={handleChange}
        />

        <InfoRow
          label="Postal Code:"
          name="postcode"
          value={form.postcode}
          onChange={handleChange}
          error={errors.postcode?.[0]}
        />

        <InfoRow
          label="Subscription"
          name="has_subscription"
          type="checkbox"
          value={form.has_subscription}
          onChange={handleChange}
        />

        <div className={styles["edit-profile__row"]}>
          <label className={styles["edit-profile__label"]}>Description:</label>

          <textarea
            className={styles["edit-profile__textarea"]}
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={4}
          />
        </div>

        <InfoRow
          label="Active"
          name="is_active"
          type="checkbox"
          value={form.is_active}
          isReadOnly
        />

        <InfoRow
          label="Created:"
          value={
            profile.created_at
              ? new Date(profile.created_at).toLocaleDateString()
              : "-"
          }
          isReadOnly
        />      
        <div className="action-buttons">
          <Link to="/my-quiz/profile" className="main-quiz-button-cancel">
            Zurück
          </Link>
          <button type="submit" className="main-quiz-button">
            Speichern
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditProfile;
