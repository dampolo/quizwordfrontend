import useVocabulary from "../../../context/vocabulary/useVocabulary";
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import useDialog from "../../../context/dialog/useDialog";
import BackButton from "../../../components/BackButton/BackButton";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import PreLoader from "../../../components/PreLoader/PreLoader";

import styles from "./edit-word.module.scss";

function validateTranslations(translations) {
  if (
    !Array.isArray(translations) ||
    translations.length !== 2 ||
    translations.some((translation) => !translation)
  ) {
    throw new Error("Expected a source and target translation.");
  }
}

function normalizeTranslation(translation) {
  return {
    id: translation.id,
    word: translation.word ?? "",
    tip: translation.tip ?? "",
    sentence: translation.sentence ?? "",
    category_id: translation.category_id ?? "",
    language: translation.language ?? "",
  };
}

export default function EditWord() {
  const {
    getConcept,
    updateWord,
    deleteWord,
    categories,
    getFiltredCategories,
    loading,
    nativeLanguage,
    userLanguages,
    clearCategories,
  } = useVocabulary();

  const { openDialog } = useDialog();

  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const languageId = searchParams.get("language");
  const targetWord = searchParams.get("target-word");

  const navigate = useNavigate();
  const returnParams = new URLSearchParams(searchParams);
  returnParams.delete("target-word");
  const returnTo = `/my-quiz/all-words?${returnParams.toString()}`;

  const [moreSource, setMoreSource] = useState(false);
  const [moreTarget, setMoreTarget] = useState(false);

  const { t } = useTranslation();

  const [formData, setFormData] = useState({
    translations: [
      {
        id: "",
        word: "",
        tip: "",
        sentence: "",
        category_id: "",
        language: "",
      },
      {
        id: "",
        word: "",
        tip: "",
        sentence: "",
        category_id: "",
        language: "",
      },
    ],
  });

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await updateWord(Number(id), formData);
      toast.success(t("EDIT_WORD.SAVED", { word: formData.translations[1].word }));
      finishSave();
    } catch (err) {
      console.error(err);

      const message = err.language || t("EDIT_WORD.SAVE_ERROR");

      toast.error(message);
    }
  }

  function finishSave() {
    navigate(returnTo);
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
    updateTranslation(index, { language: value, category_id: "" });
    clearCategories();
  }

  function handleChange(index, e) {
    const { name, value } = e.target;

    if (name === "language") {
      handleLanguageChange(index, value);
      return;
    }

    updateTranslation(index, { [name]: value });
  }

  function handleDelete() {
    openDialog({
      title: t("EDIT_WORD.DELETE_TITLE"),
      description: t("EDIT_WORD.DELETE_DESCRIPTION"),
      confirmText: t("BUTTONS.DELETE"),
      cancelText: t("BUTTONS.CANCEL"),
      confirmButtonClass: "main-quiz-button",
      cancelButtonClass: "main-quiz-button-cancel",

      onConfirm: deleteCurrentWord,
    });
  }

  async function deleteCurrentWord() {
    try {
      await deleteWord(Number(targetWord));
      toast.success(t("EDIT_WORD.DELETED", { word: formData.translations[1].word }));
      navigate(
        `/my-quiz/all-words?language=${formData.translations[1].language}`,
      );
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    let ignore = false;

    async function loadConcept() {
      try {
        const data = await getConcept(id, languageId);
        if (ignore) return;

        validateTranslations(data?.translations);

        setFormData({
          translations: data.translations.map(normalizeTranslation),
        });
      } catch (err) {
        if (!ignore) {
          console.error(err);
          toast.error(t("EDIT_WORD.LOAD_ERROR"));
        }
      }
    }

    loadConcept();

    return () => {
      ignore = true;
    };
    // Reload only when id changes; other dependencies are intentionally ignored.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const targetLanguage = formData.translations[1]?.language;

  useEffect(() => {
    if (targetLanguage) {
      getFiltredCategories(targetLanguage);
    }
  }, [targetLanguage, getFiltredCategories]);

  if (loading) {
    return (
      <div className={styles["show-container"]}>
        <PreLoader label={t("LOGIN.LOADING")} />
      </div>
    );
  }

  return (
    <section className={styles["add-word-page"]}>
      <BackButton
        to={returnTo}
        label={t("MOBILE.GO_BACK")}
        onClick={(event) => {
          event.preventDefault();
          finishSave();
        }}
      />
      <header className={styles["page-header"]}>
        <div>
          <h1>{t("ACTIVE_QUIZZES.EDIT_WORD")}</h1>
          <p>{t("EDIT_WORD.DESCRIPTION")}</p>
        </div>
      </header>

      <form className={styles["word-card"]} onSubmit={handleSubmit}>
        {categories.length > 0 && (
          <div
            className={`${styles["form-group"]} ${styles["category-group"]}`}
          >
            <label htmlFor="category">
              {t("YOUR_VOCABULARY.CATEGORY")} <span>*</span>
            </label>

            <select
              name="category_id"
              value={formData.translations[1].category_id ?? ""}
              onChange={(e) => handleChange(1, e)}
            >
              <option value="">{t("ADD_NEW_WORD.SELECT_CATEGORY")}</option>
              {categories.map((category) => (
                <option key={category.category_id} value={category.category_id}>
                  {category.category_name}
                </option>
              ))}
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

              <label
                htmlFor="source_tip"
                className={moreSource ? "" : styles["source_tip"]}
              >
                {t("ADD_NEW_WORD.TIP")}
              </label>
              <input
                type="text"
                name="tip"
                value={formData.translations[0].tip}
                onChange={(e) => handleChange(0, e)}
                placeholder={t("ADD_NEW_WORD.TIP_PLACEHOLDER")}
              />

              <label htmlFor="source_sentence">
                {t("ADD_NEW_WORD.EXAMPLE_SENTENCE")}
              </label>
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
              className={`${styles["word-panel"]} ${styles["green"]} ${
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
                    {t("TRANSLATOR.RESULT")} <span>*</span>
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
                placeholder={t("EDIT_WORD.TARGET_TIP_PLACEHOLDER")}
                autoComplete="off"
              />

              <label htmlFor="target_sentence">
                {t("ADD_NEW_WORD.EXAMPLE_SENTENCE")}
              </label>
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

        <div className={`${styles["action-buttons"]} ${styles["word-action-buttons"]}`}>
          <button
            type="button"
            onClick={handleDelete}
            className={styles["delete-button"]}
          >
            <img width={24} height={24} src="/assets/trash.svg" alt={t("EDIT_WORD.DELETE_ACTION")} />
          </button>

          <Link
            to={returnTo}
            onClick={(event) => {
              event.preventDefault();
              finishSave();
            }}
            className={`${styles["main-quiz-button-cancel"]} ${styles["cancel-btn"]}`}
          >
            {t("BUTTONS.CANCEL")}
          </Link>
          <button
            type="submit"
            className={`${styles["main-quiz-button"]} ${styles["save-btn"]}`}
          >
            {t("BUTTONS.CHANGE")}
          </button>
        </div>
      </form>
    </section>
  );
}
