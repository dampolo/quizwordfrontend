import useVocabulary from "../../../context/vocabulary/useVocabulary";
import { useState, useEffect, useEffectEvent } from "react";
import {
  Link,
  useNavigate,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import FormDialog from "../../../components/FormDialog/FormDialog";
import BackButton from "../../../components/BackButton/BackButton";
import PreLoader from "../../../components/PreLoader/PreLoader";
import { toast } from "react-toastify";
import useDialog from "../../../context/dialog/useDialog";
import { useTranslation } from "react-i18next";
import Tooltip from "@mui/material/Tooltip";

import styles from "./add-new-word.module.scss";

export default function AddNewWord() {
  const {
    categories,
    loading,
    createConcept,
    createCategory,
    getFiltredCategories,
    clearCategories,
    nativeLanguage,
    userLanguages,
  } = useVocabulary();

  const navigate = useNavigate();
  const { state } = useLocation();
  const [initialTranslations] = useState(() => state?.translations);
  const { openDialog } = useDialog();
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [categorySubmitting, setCategorySubmitting] = useState(false);
  const [categoryMessage, setCategoryMessage] = useState("");
  const [createdCategory, setCreatedCategory] = useState(null);
  const [moreSource, setMoreSource] = useState(false);
  const [moreTarget, setMoreTarget] = useState(false);
  const [searchParams] = useSearchParams();
  const language = new URLSearchParams(searchParams);
  language.get("language");
  const returnTo = `/my-quiz/all-words?${language}`

  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    category: "",
    translations: [
      {
        language: initialTranslations?.[0]?.language ?? "",
        word: initialTranslations?.[0]?.word ?? "",
        tip: "",
        sentence: "",
      },
      {
        language: initialTranslations?.[1]?.language ?? "",
        word: initialTranslations?.[1]?.word ?? "",
        tip: "",
        sentence: "",
      },
    ],
  });

  function getConceptPayload() {
    return {
      ...formData,
      translations: formData.translations.map((translation, index) =>
        index === 0
          ? { ...translation, language: nativeLanguage?.id ?? "" }
          : translation,
      ),
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const addAnother = e.nativeEvent.submitter?.value === "add-another";

    try {
      const data = await createConcept(getConceptPayload());

      // Confirmation needed
      if (data.requires_confirmation) {
        openDialog({
          title: t("ADD_NEW_WORD.MEANING_TITLE"),
          description: t("ADD_NEW_WORD.MEANING_DESCRIPTION"),
          nativeWord: data.confirmation.native_word,
          targetWord: data.confirmation.existing_translations[0].word,
          confirmText: t("BUTTONS.ADD"),
          cancelText: t("BUTTONS.CANCEL"),
          confirmButtonClass: "main-quiz-button",
          cancelButtonClass: "main-quiz-button-cancel",

          onConfirm: () => createNewConcept(addAnother),
        });

        return;
      }

      // Word already exists commt der Toast
      if (data.info?.length > 0) {
        toast.info(data.info[0]);
        return;
      }

      // Successfully created
      toast.success(t("ADD_NEW_WORD.SAVED", { word: formData.translations[1].word }));

      finishSave(addAnother);
    } catch (err) {
      const message =
        err.response?.translations?.[0] ||
        err.response?.detail ||
        t("ADD_NEW_WORD.SAVE_ERROR");
      toast.error(message);
    }
  }

  function finishSave(addAnother) {
    if (addAnother) {
      setFormData((prev) => ({
        ...prev,
        translations: prev.translations.map((translation) => ({
          ...translation,
          word: "",
          tip: "",
          sentence: "",
        })),
      }));
      return;
    }

    navigate(
      `/my-quiz/all-words?language=${formData.translations[1].language}`,
    );
  }

  async function createNewConcept(addAnother) {
    try {
      const newFormData = {
        ...getConceptPayload(),
        allow_new_meaning: true,
      };

      await createConcept(newFormData);

      toast.success(t("ADD_NEW_WORD.SAVED", { word: formData.translations[1].word }));

      finishSave(addAnother);
    } catch (err) {
      toast.error(
        err.response?.translations?.[0] ||
          err.response?.detail ||
          t("ADD_NEW_WORD.SAVE_ERROR"),
      );
    }
  }

  function updateTranslation(index, changes) {
    setFormData((prev) => ({
      ...prev,
      translations: prev.translations.map((translation, i) =>
        i === index
          ? {
              ...translation,
              ...changes,
            }
          : translation,
      ),
    }));
  }

  function handleLanguageChange(index, value) {
    updateTranslation(index, { language: value });
    clearCategories();
    setCreatedCategory(null);
    setFormData((prev) => ({ ...prev, category: "" }));

    if (index === 1 && value) {
      getFiltredCategories(value);
    }
  }

  async function handleCreateCategory(categoryName) {
    if (categorySubmitting || !formData.translations[1].language) return;
    setCategorySubmitting(true);
    setCategoryMessage("");
    try {
      const category = await createCategory({
        category_name: categoryName,
        language_id: formData.translations[1].language,
      });
      const categoryId = category.id;
      if (categoryId != null) {
        setCreatedCategory({
          category_id: categoryId,
          category_name: categoryName,
        });
        handleCategoryChange(categoryId);
      }
      await getFiltredCategories(formData.translations[1].language);
      setCategoryDialogOpen(false);
      toast.success(t("ADD_NEW_CATEGORY.CREATED", { categoryName }));
    } catch (error) {
      const detail = error.response?.category_name ?? error.response?.detail;
      const message =
        (Array.isArray(detail) ? detail[0] : detail) ||
        t("ADD_NEW_CATEGORY.CREATE_ERROR");
      setCategoryMessage(message);
      toast.error(message);
    } finally {
      setCategorySubmitting(false);
    }
  }

  const categoryOptions =
    createdCategory &&
    !categories.some(
      (category) =>
        String(category.category_id) === String(createdCategory.category_id),
    )
      ? [...categories, createdCategory]
      : categories;

  function handleCategoryChange(value) {
    setFormData((prev) => ({ ...prev, category: value }));
  }

  function handleChange(index, e) {
    const { name, value } = e.target;

    if (name === "language") {
      handleLanguageChange(index, value);
      return;
    }

    if (name === "category") {
      if (value === "__add_category__") {
        setCategoryMessage("");
        setCategoryDialogOpen(true);
        return;
      }
      handleCategoryChange(value);
      return;
    }

    updateTranslation(index, { [name]: value });
  }

  const loadInitialCategories = useEffectEvent(() => {
    if (initialTranslations?.[1]?.language) {
      getFiltredCategories(initialTranslations[1].language);
    }
  });

  useEffect(() => {
    clearCategories();
    loadInitialCategories();
  }, [clearCategories]);

  if (loading) {
    return (
      <div className="show-container ">
        <PreLoader label={t("LOGIN.LOADING")} />
      </div>
    );
  }

  return (
    <section className={styles["add-word-page"]}>
      <BackButton to={returnTo} label={t("MOBILE.GO_BACK")} />
      <header className={styles["page-header"]}>
        <div>
          <h1>{t("ADD_NEW_WORD.TITLE")}</h1>
          <p>{t("ADD_NEW_WORD.DESCRIPTION")}</p>
        </div>
      </header>

      <form className={styles["word-card"]} onSubmit={handleSubmit}>
        {formData.translations[1].language && (
          <div
            className={`${styles["form-group"]} ${styles["category-group"]}`}
          >
            <label htmlFor="word-category">
              {t("YOUR_VOCABULARY.CATEGORY")} <span></span>
            </label>

            <select
              id="word-category"
              name="category"
              value={formData.category}
              onChange={(e) => handleChange(1, e)}
            >
              <option value="">{t("ADD_NEW_WORD.SELECT_CATEGORY")}</option>
              {categoryOptions.map((category) => (
                <option key={category.category_id} value={category.category_id}>
                  {category.category_name}
                </option>
              ))}
              <option value="__add_category__" disabled={categorySubmitting}>
                + {t("ADD_NEW_CATEGORY.TITLE")}
              </option>
            </select>
          </div>
        )}

        <hr />
        <section className={styles["word-grid"]}>
          {/* Source Word */}

          <div
            className={`${styles["word-parent"]} ${moreSource ? styles["add-more-option"] : ""}`}
          >
            <div
              className={`${styles["word-panel"]} ${moreSource ? styles["add-more-option"] : ""}`}
            >
              <div className={styles["panel-title"]}>
                <span></span>
                <strong>{t("ADD_NEW_WORD.SOURCE_WORD")}</strong>
              </div>

              {/* source word container */}
              <div className={styles["source_word-contianer"]}>
                <div className={styles["source_word-input"]}>
                  <label htmlFor="source_word">
                    {t("ADD_NEW_WORD.TERM")} <span>*</span>
                  </label>
                  <input
                    name="word"
                    value={formData.translations[0].word}
                    onChange={(e) => handleChange(0, e)}
                    placeholder={t("ADD_NEW_WORD.SOURCE_WORD_PLACEHOLDER")}
                    autoComplete="off"
                    required
                  />
                </div>

                <div className={styles["source_word-lang"]}>
                  <label htmlFor="language">{t("ADD_NEW_WORD.LANGUAGE")}:</label>

                  <select value={nativeLanguage?.id || ""} disabled>
                    <option value="">{t("TRANSLATOR.SELECT_LANGUAGE")}</option>

                    {nativeLanguage && (
                      <option value={nativeLanguage.id}>
                        {nativeLanguage.language_name}
                      </option>
                    )}
                  </select>
                </div>
              </div>
              {/* source word container ende */}

              <label
                htmlFor="source_tip"
                className={moreTarget ? "" : styles["target_tip"]}
              >
                {t("ADD_NEW_WORD.TIP")}
              </label>
              <input
                type="text"
                name="tip"
                value={formData.translations[0].tip}
                onChange={(e) => handleChange(0, e)}
                placeholder={t("ADD_NEW_WORD.TIP_PLACEHOLDER")}
                autoComplete="off"
              />

              <label htmlFor="source_sentence">{t("ADD_NEW_WORD.EXAMPLE_SENTENCE")}</label>
              <textarea
                name="sentence"
                value={formData.translations[0].sentence}
                onChange={(e) => handleChange(0, e)}
                placeholder={t("ADD_NEW_WORD.EXAMPLE_SENTENCE_PLACEHOLDER")}
              />
            </div>

            <div className={styles["button-container"]}>
              {!moreSource ? (
                <button
                  className={styles["more-source-button"]}
                  type="button"
                  onClick={() => setMoreSource((prev) => !prev)}
                >
                  {t("ADD_NEW_WORD.MORE")}
                </button>
              ) : (
                <button
                  className={styles["more-source-button"]}
                  type="button"
                  onClick={() => setMoreSource((prev) => !prev)}
                >
                  {t("ADD_NEW_WORD.LESS")}
                </button>
              )}
            </div>
          </div>

          {/* Target Word */}

          <div
            className={`${styles["word-parent"]} ${
              moreTarget ? styles["add-more-option"] : ""
            }`}
          >
            <div
              className={`${styles["word-panel"]} ${styles.green} ${
                moreTarget ? styles["add-more-option"] : ""
              }`}
            >
              <div className={styles["panel-title"]}>
                <span></span>
                <strong>{t("ADD_NEW_WORD.TARGET_WORD")}</strong>
              </div>
              <div className={styles["target_word-contianer"]}>
                <div className={styles["target_word-input"]}>
                  <label htmlFor="target_word">
                    {t("ADD_NEW_WORD.TERM")} <span>*</span>
                  </label>
                  <input
                    type="text"
                    name="word"
                    value={formData.translations[1].word || ""}
                    onChange={(e) => handleChange(1, e)}
                    placeholder={t("ADD_NEW_WORD.TARGET_WORD_PLACEHOLDER")}
                    autoComplete="off"
                    required
                  />
                </div>

                <div className={styles["target_word-lang"]}>
                  <label htmlFor="language">{t("ADD_NEW_WORD.LANGUAGE")}:</label>

                  <select
                    name="language"
                    value={formData.translations[1]?.language}
                    onChange={(e) => handleChange(1, e)}
                    required
                  >
                    <option value="">{t("TRANSLATOR.SELECT_LANGUAGE")}</option>
                    {userLanguages.map((lang) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.language_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <label
                htmlFor="target_tip"
                className={moreTarget ? "" : styles["target_tip"]}
              >
                {t("ADD_NEW_WORD.TIP")}
              </label>
              <input
                type="text"
                name="tip"
                value={formData.translations[1].tip}
                onChange={(e) => handleChange(1, e)}
                placeholder={t("ADD_NEW_WORD.TIP_PLACEHOLDER")}
                autoComplete="off"
              />

              <label htmlFor="target_sentence">{t("ADD_NEW_WORD.EXAMPLE_SENTENCE")}</label>
              <textarea
                name="sentence"
                value={formData.translations[1].sentence}
                onChange={(e) => handleChange(1, e)}
                placeholder={t("ADD_NEW_WORD.EXAMPLE_SENTENCE_PLACEHOLDER")}
              />
            </div>
            <div className={styles["button-container"]}>
              {!moreTarget ? (
                <button
                  className={styles["more-target-button"]}
                  type="button"
                  onClick={() => setMoreTarget((prev) => !prev)}
                >
                  {t("ADD_NEW_WORD.MORE")}
                </button>
              ) : (
                <button
                  className={styles["more-target-button"]}
                  type="button"
                  onClick={() => setMoreTarget((prev) => !prev)}
                >
                  {t("ADD_NEW_WORD.LESS")}
                </button>
              )}
            </div>
          </div>
        </section>

        <div className={styles["pro-tip"]}>
          <span>💡</span>
          <div>
            <strong>{t("ADD_NEW_WORD.PRO_TIP")}</strong>
            <p>{t("ADD_NEW_WORD.PRO_TIP_TEXT")}</p>
          </div>
        </div>

        <hr />

        <div
          className={`${styles["action-buttons"]} ${styles["word-action-buttons"]}`}
        >
          <Link
            to="/my-quiz/all-words"
            className={`${styles["main-quiz-button-cancel"]} ${styles["cancel-btn"]}`}
          >
            {t("BUTTONS.CANCEL")}
          </Link>
          <button
            type="submit"
            className={`${styles["main-quiz-button"]} ${styles["save-btn"]}`}
          >
            {t("BUTTONS.SAVE")}
          </button>
          <Tooltip
            title={t("ADD_NEW_WORD.SAVE_AND_ADD_ANOTHER")}
            placement="top"
            arrow
          >
            <button
              type="submit"
              value="add-another"
              className={`${styles["main-quiz-button"]} ${styles["save-btn"]}`}
            >
              {t("BUTTONS.SAVE")} +
            </button>
          </Tooltip>
        </div>
      </form>
      <FormDialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        onSubmit={handleCreateCategory}
        dialogTitle={t("ADD_NEW_CATEGORY_BUTTON.TITLE_2")}
        dialogDescription={t("ADD_NEW_WORD.CATEGORY_DIALOG_DESCRIPTION")}
        inputName="category_name"
        inputLabel={t("ADD_NEW_CATEGORY.CATEGORY_NAME")}
        formId="create-word-category-form"
        submitting={categorySubmitting}
        preserveInputOnSubmit
        message={categoryMessage}
      />
    </section>
  );
}
