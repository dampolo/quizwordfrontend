import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import useVocabulary from "../../../context/vocabulary/useVocabulary";
import BackButton from "../../../components/BackButton/BackButton";
import EditButton from "../../../components/EditButton/EditButton";

import WordAudioLoop from "./WordAudioLoop/word-audio-loop";


import PreLoader from "../../../components/PreLoader/PreLoader";
import styles from "./show-word.module.scss";
import SpeakButton from "../../../components/SpeakButton/SpeakButton";
import RepeadButton from "../../../components/RepeadButton/RepeadButton";

export default function ShowWord() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { getConcept, speakWord, speakActive, activeSpeechId } =
    useVocabulary();
  const languageId = searchParams.get("language");
  const [formData, setFormData] = useState(null);
  const [wordLoaded, setWordLoaded] = useState(false);
  const audioDialogRef = useRef(null);
  const [audioOpen, setAudioOpen] = useState(false);
  const translations = formData?.translations;
  const target = translations?.[1];
  const returnParams = new URLSearchParams(searchParams);
  returnParams.delete("target-word");
  const editParams = new URLSearchParams(returnParams);
  if (target) {
    editParams.set("target-word", String(target.id));
    editParams.set("language", String(target.language));
  }
  const canRepeat = wordLoaded && Boolean(translations?.[0]?.word && translations?.[1]?.word);

  function openAudioDialog() {
    audioDialogRef.current.showModal();
    setAudioOpen(true);
  }

  function closeAudioDialog() {
    audioDialogRef.current.close();
  }

  const showLoadError = useEffectEvent(() => {
    toast.error(t("SHOW_WORD.LOAD_ERROR"));
  });

  useEffect(() => {
    async function loadWord() {
      setWordLoaded(false);
      try {
        const concept = await getConcept(id, languageId);
        setFormData(concept);
      } catch (err) {
        console.error(err);
        showLoadError();
      } finally {
        setWordLoaded(true);
      }
    }

    loadWord();
  }, [id, languageId, getConcept]);

  return (
    <section className={styles["show-word-page"]}>
      <div className={styles["actions"]}>
        <BackButton
          to={`/my-quiz/all-words?${returnParams}`}
          className={styles["arrow-back"]}
          label={t("MOBILE.GO_BACK")}
        />

        <RepeadButton
          onClick={openAudioDialog}
          disabled={!canRepeat}
          label={t("SHOW_WORD.REPEAT")}
        />

        {target && (
          <EditButton
            to={`/my-quiz/${id}/edit-word?${editParams}`}
            label={t("ACTIVE_QUIZZES.EDIT_WORD")}
          />
        )}
      </div>

      <h1>{t("SHOW_WORD.TITLE")}</h1>

      {!wordLoaded ? (
        <PreLoader label={t("LOGIN.LOADING")} />
      ) : (
        <div className={styles["word-grid"]}>
          {formData?.translations?.[0] && (
            <article className={styles["word-card"]}>
              <header className={styles["word-header"]}>
                <div className={styles["word-language"]}>
                  <p className={styles.language}>
                    {formData.translations[0].language_name}
                  </p>

                  <button
                    type="button"
                    aria-label={t("SHOW_WORD.PRONOUNCE", { word: formData.translations[0].word })}
                    onClick={() =>
                      speakWord(
                        formData.translations[0].word,
                        formData.translations[0].language_code,
                        formData.translations[0].id,
                      )
                    }
                  >
                    <SpeakButton
                      speakActive={
                        speakActive &&
                        activeSpeechId === formData.translations[0].id
                      }
                    />
                  </button>
                </div>
                <h2>{formData.translations[0].word}</h2>
              </header>

              <div className={styles["word-detail"]}>
                <h3>{t("SHOW_WORD.TIP")}</h3>
                <p>{formData.translations[0].tip || "---"}</p>
              </div>

              <div className={styles["word-detail"]}>
                <h3>{t("SHOW_WORD.EXAMPLE_SENTENCE")}</h3>
                <p>{formData.translations[0].sentence || "---"}</p>
              </div>
            </article>
          )}

          {formData?.translations?.[1] && (
            <article className={styles["word-card"]}>
              <header className={styles["word-header"]}>
                <div className={styles["word-language"]}>
                  <p className={styles.language}>
                    {formData.translations[1].language_name}
                  </p>
                  <button
                    type="button"
                    aria-label={t("SHOW_WORD.PRONOUNCE", { word: formData.translations[1].word })}
                    onClick={() =>
                      speakWord(
                        formData.translations[1].word,
                        formData?.translations[1].language_code,
                        formData.translations[1].id,
                      )
                    }
                  >
                    <SpeakButton
                      speakActive={
                        speakActive &&
                        activeSpeechId === formData.translations[1].id
                      }
                    />
                  </button>
                </div>

                <h2>{formData.translations[1].word}</h2>
              </header>

              <div className={styles["word-detail"]}>
                <h3>{t("SHOW_WORD.TIP")}</h3>
                <p>{formData.translations[1].tip || "---"}</p>
              </div>

              <div className={styles["word-detail"]}>
                <h3>{t("SHOW_WORD.EXAMPLE_SENTENCE")}</h3>
                <p>{formData.translations[1].sentence || "---"}</p>
              </div>
            </article>
          )}
        </div>
      )}

      <dialog
        ref={audioDialogRef}
        className={styles["audio-dialog"]}
        aria-labelledby="word-audio-title"
        onClose={() => setAudioOpen(false)}
      >
        {audioOpen && canRepeat && (
          <WordAudioLoop translations={translations} onClose={closeAudioDialog} />
        )}
      </dialog>
    </section>
  );
}
