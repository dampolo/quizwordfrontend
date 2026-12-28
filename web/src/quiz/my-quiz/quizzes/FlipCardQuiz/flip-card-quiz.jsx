import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import styles from "./flip-card-quiz.module.scss";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import useQuiz from "../../../../context/quiz/useQuiz";
import SpeakButton from "../../../../components/SpeakButton/SpeakButton";
import PreLoader from "../../../../components/PreLoader/PreLoader";
import useVocabulary from "../../../../context/vocabulary/useVocabulary";

function FlipCardQuiz({ reverse = false }) {
  const { t } = useTranslation();
  const firstTranslation = reverse ? 1 : 0;
  const secondTranslation = reverse ? 0 : 1;
  const [quiz, setQuiz] = useState(null);
  const { id } = useParams();
  const { getQuizWords, loadFlipCard } = useQuiz();
  const { speakWord, speakActive } = useVocabulary();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") === "true";
  const language = searchParams.get("language");
  const [isFlipped, setIsFlipped] = useState(false);
  const totalQuestions = quiz?.concepts?.length ?? 0;
  const questionNumber = totalQuestions ? currentQuestion + 1 : 0;

  function progressBar(hidden) {
    return (
      <div
        className={styles.progress}
        role="progressbar"
        aria-hidden={hidden}
        aria-label={t("WEBSITE.EXAMPLES.PROGRESS")}
        aria-valuemin={0}
        aria-valuemax={totalQuestions || 1}
        aria-valuenow={questionNumber}
      >
        <span
          className={styles["progress__fill"]}
          style={{
            width: `${totalQuestions ? (questionNumber / totalQuestions) * 100 : 0}%`,
          }}
        />
      </div>
    );
  }

  function toggleFlipped() {
    setIsFlipped((prev) => !prev);
  }

  const [pendingDirection, setPendingDirection] = useState(null);

  function adjustCurrentQuestion(direction) {
    if (isFlipped) {
      // Flip to the front first and remember the direction.
      setPendingDirection(direction);
      setIsFlipped(false);
      return;
    }

    // The card is already showing its front.
    if (direction === "previous") {
      showPreviousQuestion();
    } else {
      showNextQuestion();
    }
  }

  function showNextQuestion() {
    const isLastWord = currentQuestion === quiz.concepts.length - 1;

    if (isLastWord) {
      setCurrentQuestion(0);
    } else {
      setCurrentQuestion((prev) => prev + 1);
    }
  }

  function showPreviousQuestion() {
    const isFirstWord = currentQuestion === 0;

    if (isFirstWord) {
      setCurrentQuestion(quiz.concepts.length - 1);
    } else {
      setCurrentQuestion((prev) => prev - 1);
    }
  }

  // When the card has finished flipping,
  // check whether we are supposed to change the question.
  // If yes, go to the next question.
  function handleTransitionEnd(event) {
    if (event.propertyName !== "transform" || !pendingDirection) {
      return;
    }

    if (pendingDirection === "previous") {
      showPreviousQuestion();
    } else {
      showNextQuestion();
    }

    setPendingDirection(null);
  }

  useEffect(() => {
    async function loadData() {
      const isFlipcard = true;
      try {
        const quizData = await getQuizWords(id, isFlipcard);
        setQuiz(quizData);
      } catch (error) {
        console.error(error);
      }
    }
    loadData();
  }, [id]);

  function cancel() {
    if (redirect) {
      navigate(`/my-quiz/all-quizzes?language=${language}`);
    } else {
      navigate(`/my-quiz/${id}/all-quiz-words?language=${language}`);
    }
  }

  return (
    <section className={`play-quiz ${styles["play-quiz"]}`}>
      {/* Front */}
      <div
        className={`${styles["flip-card-inner"]} ${isFlipped ? styles["flipped"] : ""}`}
        onTransitionEnd={handleTransitionEnd}
      >
        {/* FRONT */}
        <div className={styles["flip-card-front"]}>
          {progressBar(isFlipped)}
          <span className={styles["quiz-name"]}>{quiz?.quiz_name}</span>

          {/* Sound */}
          <button
            className={styles["sound-button"]}
            type="button"
            aria-label={t("WEBSITE.EXAMPLES.PLAY_AUDIO")}
            onClick={() =>
              speakWord(
                quiz?.concepts[currentQuestion].translations[firstTranslation]
                  .word,
                quiz?.concepts[currentQuestion].translations[firstTranslation]
                  .language_code,
              )
            }
          >
            <SpeakButton speakActive={speakActive} />
          </button>
          {/* Sound Ende */}

          <span className={styles["languages"]}>
            {
              quiz?.concepts[currentQuestion].translations[firstTranslation]
                .language_name
            }{" "}
            →{" "}
            {
              quiz?.concepts[currentQuestion].translations[secondTranslation]
                .language_name
            }
          </span>

          <button
            type="button"
            className={styles["quiz-card__cancel"]}
            onClick={cancel}
          >
            <img width={25} height={25} src="/assets/xbox.svg" alt={t("WEBSITE.EXAMPLES.CLOSE")} />
          </button>

          <div className={styles["quiz-card__header"]}>
            <h1
              className={`${styles["quiz-card__title-learn"]} ${styles["flip-title"]}`}
            >
              {loadFlipCard ? (
                <PreLoader label={t("LOGIN.LOADING")} />
              ) : (
                quiz?.concepts[currentQuestion].translations[firstTranslation]
                  .word
              )}
            </h1>
          </div>

          <div className={styles["quiz-card__form"]}>
            {/* Buttons */}
            <div className={styles["buttons-flip"]}>
              <button
                type="button"
                className={styles["flip-card-button"]}
                aria-label={t("WEBSITE.EXAMPLES.PREVIOUS")}
                onClick={() => adjustCurrentQuestion("previous")}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width={32}
                  height={32}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#ffff"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>

              <button
                type="button"
                className={styles["flip-card-button"]}
                aria-label={t("WEBSITE.EXAMPLES.NEXT")}
                onClick={() => adjustCurrentQuestion("next")}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width={32}
                  height={32}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#ffff"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>

              <button
                type="button"
                className={styles["turn-around"]}
                onClick={toggleFlipped}
              >
                <img
                  width={48}
                  height={48}
                  src="/assets/turn-around.svg"
                  alt={t("WEBSITE.EXAMPLES.FLIP_CARD")}
                />
              </button>
            </div>
            {/* Buttons ENDE */}
            <span></span>
          </div>
        </div>
        {/* Front ENDE*/}

        {/* Back */}
        <div className={styles["flip-card-back"]}>
          {progressBar(!isFlipped)}
          <span className={styles["languages"]}>
            {
              quiz?.concepts[currentQuestion].translations[secondTranslation]
                .language_name
            }
          </span>

          {/* Sound */}
          <button
            aria-label={t("WEBSITE.EXAMPLES.PLAY_AUDIO")}
            onClick={() =>
              speakWord(
                quiz?.concepts[currentQuestion].translations[secondTranslation]
                  .word,
                quiz?.concepts[currentQuestion].translations[secondTranslation]
                  .language_code,
              )
            }
          >
            <SpeakButton speakActive={speakActive} />
          </button>
          {/* Sound Ende */}

          <button
            type="button"
            className={styles["quiz-card__cancel"]}
            onClick={cancel}
          >
            <img width={25} height={25} src="/assets/xbox.svg" alt={t("WEBSITE.EXAMPLES.CLOSE")} />
          </button>

          {/* translation */}
          <div className={styles["quiz-card__form"]}>
            <span className={styles["quiz-card__line"]}></span>

            <h1
              className={`${styles["quiz-card__answer-wrapper-learn"]} ${styles["flip-title"]}`}
            >
              {
                quiz?.concepts[currentQuestion].translations[secondTranslation]
                  .word
              }
            </h1>
          </div>

          {/* Buttons */}
          <div className={styles["buttons-flip"]}>
            <button
              type="button"
              className={styles["flip-card-button"]}
              aria-label={t("WEBSITE.EXAMPLES.PREVIOUS")}
              onClick={() => adjustCurrentQuestion("previous")}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width={32}
                height={32}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffff"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>

            <button
              type="button"
              className={styles["flip-card-button"]}
              aria-label={t("WEBSITE.EXAMPLES.NEXT")}
              onClick={() => adjustCurrentQuestion("next")}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width={32}
                height={32}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffff"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>

            <button
              type="button"
              className={styles["turn-around"]}
              onClick={toggleFlipped}
            >
              <img
                width={48}
                height={48}
                src="/assets/turn-around.svg"
                alt={t("WEBSITE.EXAMPLES.FLIP_CARD")}
              />
            </button>
          </div>
          <span>
            {
              quiz?.concepts[currentQuestion].translations[secondTranslation]
                .sentence
            }
          </span>
          {/* Buttons ENDE */}
        </div>
        {/* Back ENDE */}
      </div>
    </section>
  );
}

export default FlipCardQuiz;
