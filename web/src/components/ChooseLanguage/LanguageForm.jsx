import { useTranslation } from "react-i18next";

function getLanguageName(language, languageNames) {
  const { language_code: code, language_name: name } = language;
  if (!code) return name;

  try {
    return languageNames.of(code.trim().replaceAll("_", "-")) ?? name;
  } catch {
    return name;
  }
}

function LanguageForm({
  languages,
  nativeLanguage,
  learningLanguages,
  onNativeChange,
  onLearningChange,
  onSubmit,
  buttonText,
}) {
  const { t, i18n } = useTranslation();
  const languageNames = new Intl.DisplayNames(i18n.resolvedLanguage, {
    type: "language",
    fallback: "none",
  });
  const options = languages.map((language) => ({
    id: language.id,
    name: getLanguageName(language, languageNames),
  }));

  return (
    <form onSubmit={onSubmit}>
      <h1 className="form-title">{t("CHOOSE_LANGUAGES.TITLE")}</h1>
      <div className="input-container">
        <p className="description">{t("CHOOSE_LANGUAGES.NATIVE_LANGUAGE")}</p>

        {options.map((language) => (
          <label key={language.id} className="radio-option">
            <input
              type="radio"
              value={language.id}
              checked={nativeLanguage === language.id}
              onChange={() => onNativeChange(language.id)}
            />
            {language.name}
          </label>
        ))}
      </div>

      <div className="input-container">
        <p className="description">{t("CHOOSE_LANGUAGES.LEARNING_LANGUAGES")}</p>

        {options.map((language) => (
          <label key={language.id} className="checkbox-option">
            <input
              type="checkbox"
              checked={learningLanguages.includes(language.id)}
              disabled={language.id === nativeLanguage}
              onChange={() => onLearningChange(language.id)}
            />
            {language.name}
          </label>
        ))}
      </div>

      <button
        type="submit"
        className="main-quiz-button"
        disabled={!(nativeLanguage && learningLanguages.length >= 1)}
      >
        {buttonText}
      </button>
    </form>
  );
}

export default LanguageForm;
