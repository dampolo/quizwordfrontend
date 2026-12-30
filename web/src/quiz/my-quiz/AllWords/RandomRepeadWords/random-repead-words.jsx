import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import useVocabulary from "../../../../context/vocabulary/useVocabulary";
import useScreenWakeLock from "../../../../hooks/useScreenWakeLock";
import PreLoader from "../../../../components/PreLoader/PreLoader";
import styles from "./random-repead-words.module.scss";

function RandomRepeadWords() {
  const { t } = useTranslation();
  const { getRandomRepeatWords } = useVocabulary();
  const [params] = useSearchParams();
  const language = params.get("language");
  const navigate = useNavigate();
  const [conceptIndex, setConceptIndex] = useState(0);
  const indexRef = useRef(0);
  const dialogRef = useRef(null);
  const settingsRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [concepts, setConcepts] = useState([]);
  const [answerHidden, setAnswerHidden] = useState(false);
  const [pause, setPause] = useState(() => {
    try {
      const seconds = Number(localStorage.getItem("random-repeat-words:pause-seconds"));
      return [1, 2, 3, 5].includes(seconds) ? seconds * 1000 : 1000;
    } catch {
      return 1000;
    }
  });
  const [manual, setManual] = useState(false);
  const [errorKey, setErrorKey] = useState("");
  const titleId = useId();
  const answerId = useId();
  const pauseId = useId();
  const manualId = useId();
  const settingsId = useId();
  const settingsTitleId = useId();
  const current = concepts[conceptIndex];
  const screenAwake = useScreenWakeLock(playing);
  const showError = useEffectEvent((key, detail) => {
    toast.error(detail || t(key));
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal?.();
    return () => dialog.close?.();
  }, []);

  useEffect(() => {
    if (!language) return;
    const controller = new AbortController();
    const storageKey = `random-repeat-words:${language}`;

    function validConcepts(data) {
      const items = Array.isArray(data) ? data : data?.concepts ?? data?.results;
      if (!Array.isArray(items)) return [];
      return items.filter((word) => word?.translations?.[0]?.word && word?.translations?.[1]?.word);
    }

    async function loadWords() {
      setLoading(true);
      setPlaying(false);
      setConceptIndex(0);
      indexRef.current = 0;
      setErrorKey("");
      setConcepts([]);
      try {
        const data = await getRandomRepeatWords(language, { signal: controller.signal });
        if (controller.signal.aborted) return;
        let items = validConcepts(data);
        if (!items.length) {
          setErrorKey("RANDOM_REPEAT_WORDS.NO_REPEAT_WORDS");
          showError("RANDOM_REPEAT_WORDS.NO_REPEAT_WORDS");
          return;
        }
        try {
          localStorage.setItem(storageKey, JSON.stringify(items));
          items = validConcepts(JSON.parse(localStorage.getItem(storageKey)));
        } catch {
          showError("RANDOM_REPEAT_WORDS.CACHE_ERROR");
        }
        setConcepts(items);
      } catch (error) {
        if (!controller.signal.aborted) {
          const detail = error.response?.detail;
          const key = error.status === 404 && detail
            ? "RANDOM_REPEAT_WORDS.NO_REPEAT_WORDS"
            : "RANDOM_REPEAT_WORDS.LOAD_ERROR";
          setErrorKey(key);
          showError(key, detail);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadWords();
    return () => controller.abort();
  }, [language, getRandomRepeatWords]);

  useEffect(() => {
    if (!playing || !concepts.length) return;
    const controller = new AbortController();
    let timer;

    function fail(key) {
      if (controller.signal.aborted) return;
      controller.abort();
      window.speechSynthesis.cancel();
      setLoading(false);
      setPlaying(false);
      setErrorKey(key);
      showError(key);
    }

    function speak(word, index) {
      if (controller.signal.aborted) return;
      const translation = word.translations[index];
      const utterance = new window.SpeechSynthesisUtterance(translation.word);
      utterance.lang = translation.language_code || (index === 0 ? "de-DE" : "en-GB");
      utterance.onend = () => {
        if (controller.signal.aborted) return;
        if (index === 0) speak(word, 1);
        else if (manual) setPlaying(false);
        else timer = setTimeout(() => {
          playWord((indexRef.current + 1) % concepts.length);
        }, pause);
      };
      utterance.onerror = () => fail("WEBSITE.EXAMPLES.AUDIO_ERROR");
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        utterance.onerror();
      }
    }

    function playWord(index = indexRef.current) {
      if (controller.signal.aborted) return;
      indexRef.current = index;
      const word = concepts[index];
      setConceptIndex(index);
      speak(word, 0);
    }

    playWord();
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.speechSynthesis?.cancel();
    };
  }, [playing, concepts, pause, manual]);

  function handlePauseChange(event) {
    const milliseconds = Number(event.target.value);
    setPause(milliseconds);
    try {
      localStorage.setItem("random-repeat-words:pause-seconds", String(milliseconds / 1000));
    } catch {
      toast.error(t("RANDOM_REPEAT_WORDS.PAUSE_SAVE_ERROR"));
    }
  }

  function togglePlayback() {
    if (!playing && (!window.speechSynthesis || !window.SpeechSynthesisUtterance)) {
      setErrorKey("WEBSITE.EXAMPLES.AUDIO_UNAVAILABLE");
      toast.error(t("WEBSITE.EXAMPLES.AUDIO_UNAVAILABLE"));
      return;
    }
    setErrorKey("");
    setPlaying((value) => !value);
  }

  return (
    <dialog ref={dialogRef} className={`play-quiz ${styles.player}`} aria-labelledby={titleId}
      onCancel={() => navigate(`/my-quiz/all-words?${params}`)}>
      <div className={`${styles["quiz-card"]} ${styles["learn-card"]}`} aria-busy={loading}>
        <span className={styles.languages}>
          {current?.translations[0].language_name} → {current?.translations[1].language_name}
        </span>
        <div className={styles.progress} role="progressbar"
          aria-label={t("WORD_AUDIO_LOOP.PROGRESS")} aria-valuemin={0}
          aria-valuemax={concepts.length || 1} aria-valuenow={current ? conceptIndex + 1 : 0}>
          <span className={styles["progress__fill"]}
            style={{ width: `${current ? ((conceptIndex + 1) / concepts.length) * 100 : 0}%` }} />
        </div>
        <h1 id={titleId} className="visually-hidden">{t("YOUR_VOCABULARY.REPEAT_TITLE")}</h1>
        <button type="button" name="close" className={styles["quiz-card__cancel"]}
          aria-label={t("RANDOM_REPEAT_WORDS.BACK")} onClick={() => navigate(`/my-quiz/all-words?${params}`)}>
          <img width={25} height={25} src="/assets/xbox.svg" alt="" />
        </button>
        <div className={styles["quiz-card__header"]}>
          {loading && !current ? <div aria-hidden="true"><PreLoader label={t("LOGIN.LOADING")} /></div> : (
            <p data-word="source" className={styles["quiz-card__title-learn"]} lang={current?.translations[0].language_code}>
              {current?.translations[0].word || t("RANDOM_REPEAT_WORDS.START_HINT")}
            </p>
          )}
        </div>
        <div className={styles["quiz-card__form"]}>
          {answerHidden && <div className={styles.overlay} aria-hidden="true" />}
          <span className={styles["quiz-card__line"]} />
          <span id={answerId} aria-hidden={answerHidden} lang={current?.translations[1].language_code}
            className={styles["quiz-card__answer-wrapper-learn"]}>{current?.translations[1].word}</span>
          <button type="button" name="toggle-answer" className={styles["quiz-card__toggle-answer"]}
            onClick={() => setAnswerHidden((value) => !value)} disabled={!current}
            aria-label={t("WEBSITE.EXAMPLES.HIDE_TRANSLATION")} aria-controls={answerId} aria-pressed={answerHidden}>
            <img width={24} height={24} src={answerHidden ? "/assets/eye.svg" : "/assets/eye-off.svg"} alt="" />
          </button>
        </div>
        <div className={styles["quiz-card__playback-controls"]}>
        <button type="button" name="random-repeat" className="main-quiz-button"
          onClick={togglePlayback} disabled={!language || loading || !concepts.length} aria-pressed={playing}>
          {t(playing ? "WEBSITE.EXAMPLES.STOP_AUDIO_LOOP" : "WEBSITE.EXAMPLES.START_AUDIO_LOOP")}
        </button>
          <button type="button" name="next-word" aria-label={t("WEBSITE.EXAMPLES.NEXT")}
            className={`next-button ${styles["next-button"]}`}
            disabled={!manual || playing || loading || !concepts.length}
            onClick={() => {
              indexRef.current = (indexRef.current + 1) % concepts.length;
              setConceptIndex(indexRef.current);
            }}>
            <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
        <button type="button" name="open-settings" className={styles["quiz-card__settings-button"]}
          aria-label={t("RANDOM_REPEAT_WORDS.OPEN_SETTINGS")} aria-haspopup="dialog" aria-controls={settingsId}
          onClick={() => {
            setPlaying(false);
            settingsRef.current.showModal();
          }}>
          <img src="/assets/settings.svg" width={24} height={24} alt="" />
        </button>
        <dialog ref={settingsRef} id={settingsId} className={styles["settings-dialog"]}
          aria-labelledby={settingsTitleId} onCancel={(event) => event.stopPropagation()}>
          <button type="button" name="close-settings" className={styles["settings-dialog__close"]}
            aria-label={t("RANDOM_REPEAT_WORDS.CLOSE_SETTINGS")} onClick={() => settingsRef.current.close()}>
            <img src="/assets/xbox.svg" width={25} height={25} alt="" />
          </button>
          <h2 id={settingsTitleId}>{t("RANDOM_REPEAT_WORDS.SETTINGS")}</h2>
          <div className={styles["quiz-card__settings"]}>
          <label htmlFor={pauseId}>{t("RANDOM_REPEAT_WORDS.PAUSE")}</label>
          <select id={pauseId} name="pause" value={pause} disabled={playing || manual}
            onChange={handlePauseChange}>
            <option value={1000}>{t("RANDOM_REPEAT_WORDS.SECONDS", { count: 1 })}</option>
            <option value={2000}>{t("RANDOM_REPEAT_WORDS.SECONDS", { count: 2 })}</option>
            <option value={3000}>{t("RANDOM_REPEAT_WORDS.SECONDS", { count: 3 })}</option>
            <option value={5000}>{t("RANDOM_REPEAT_WORDS.SECONDS", { count: 5 })}</option>
          </select>
          <label htmlFor={manualId}>
            <input id={manualId} name="manual" type="checkbox" checked={manual} disabled={playing}
              onChange={(event) => setManual(event.target.checked)} />
            {t("RANDOM_REPEAT_WORDS.MANUAL")}
          </label>
          </div>
        </dialog>
      </div>
      <p role="status" aria-live="polite" aria-atomic="true" className={styles["quiz-card__status"]}>
        {errorKey ? t(errorKey) : loading ? t("RANDOM_REPEAT_WORDS.LOADING")
          : !language ? t("RANDOM_REPEAT_WORDS.NO_LANGUAGE")
          : playing ? t(screenAwake ? "RANDOM_REPEAT_WORDS.PLAYING_SCREEN_AWAKE" : "RANDOM_REPEAT_WORDS.PLAYING")
          : concepts.length ? t("RANDOM_REPEAT_WORDS.READY", { count: concepts.length })
          : t("WORD_AUDIO_LOOP.EMPTY")}
      </p>
    </dialog>
  );
}

export default RandomRepeadWords;
