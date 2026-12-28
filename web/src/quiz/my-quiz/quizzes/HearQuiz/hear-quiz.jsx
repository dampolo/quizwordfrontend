import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import useQuiz from "../../../../context/quiz/useQuiz";
import { toast } from "react-toastify";
import styles from "./hear-quiz.module.scss";
import useVocabulary from "../../../../context/vocabulary/useVocabulary";
import SpeakButton from "../../../../components/SpeakButton/SpeakButton";

function HearQuiz() {
  const { t } = useTranslation();
  const { getQuizWords, postQuizAnswers } = useQuiz();
  const { id } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const navigate = useNavigate();
  const { speakWord, speakActive } = useVocabulary();
  const [searchParams] = useSearchParams();
  const [hint, setHint] = useState(false);
  const redirect = searchParams.get("redirect") === "true";
  const language = searchParams.get("language");

  const [formData, setFormData] = useState({
    answer: "",
  });

  const [answers, setAnswers] = useState([]);
  const totalQuestions = quiz?.concepts?.length ?? 0;
  const questionNumber = totalQuestions ? currentQuestion + 1 : 0;

  function handleAnswer(e) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function saveCurrentAnswer() {
    const updatedAnswers = [
      ...answers,
      {
        id: quiz.concepts[currentQuestion].id,
        answer: formData.answer,
      },
    ];

    setAnswers(updatedAnswers);
    return updatedAnswers;
  }

  async function submitQuiz(updatedAnswers) {
    const payload = {
      direction: "FORWARD",
      answers: updatedAnswers,
    };

    try {
      const result = await postQuizAnswers(id, payload);

      navigate(`/my-quiz/${id}/quiz-results`, {
        state: result,
      });
    } catch (error) {
      console.error("Quiz could not be submitted:", error);
      toast.error(t("HEAR_QUIZ.SUBMIT_ERROR"));
    }
  }

  function goToNextQuestion() {
    setCurrentQuestion(currentQuestion + 1);
    setFormData({
      answer: "",
    });
  }

  async function adjustCurrentQuestion() {
    setHint(false);
    const updatedAnswers = saveCurrentAnswer();
    const isLastQuestion = currentQuestion === quiz.concepts.length - 1;

    if (isLastQuestion) {
      await submitQuiz(updatedAnswers);
      return;
    }

    goToNextQuestion();
  }

  const requestQuiz = useEffectEvent(getQuizWords);
  const showLoadError = useEffectEvent(() => {
    toast.error(t("HEAR_QUIZ.LOAD_ERROR"));
  });

  useEffect(() => {
    async function loadData() {
      try {
        const quizData = await requestQuiz(id);
        setQuiz(quizData);
      } catch (error) {
        console.error(error);
        showLoadError();
      }
    }
    loadData();
  }, [id]);

  function cancel() {
    if (redirect) {
      navigate(`/my-quiz/all-quizzes?language=${language}`);
    } else {
      navigate(`/my-quiz/${id}/all-quiz-words`);
    }
  }

  return (
    <section className="play-quiz">
      <div className={styles["quiz-card"]}>
        <div className={styles.progress} role="progressbar"
          aria-label={t("WEBSITE.EXAMPLES.PROGRESS")} aria-valuemin={0}
          aria-valuemax={totalQuestions || 1} aria-valuenow={questionNumber}>
          <span className={styles["progress__fill"]}
            style={{ width: `${totalQuestions ? (questionNumber / totalQuestions) * 100 : 0}%` }} />
        </div>
        <span className={styles["quiz-card__languages"]}>
          {quiz?.concepts[currentQuestion].translations[0].language_name} →{" "}
          {quiz?.concepts[currentQuestion].translations[1].language_name}
        </span>
        <span className={styles["quiz-card__quiz-name"]}>
          {quiz?.quiz_name}
        </span>
        <button
          type="button"
          onClick={cancel}
          className={styles["quiz-card__cancel"]}
          to={`/my-quiz/${id}/all-quiz-words`}
        >
          <img width={25} height={25} src="/assets/xbox.svg" alt={t("WEBSITE.EXAMPLES.CLOSE")} />
        </button>
        <div className={styles["quiz-card__header"]}>
          <button
            type="button"
            className={styles["quiz-card__title"]}
            aria-label={t("WEBSITE.EXAMPLES.PLAY_AUDIO")}
            onClick={() =>
              speakWord(
                quiz?.concepts[currentQuestion].translations[1].word,
                quiz?.concepts[currentQuestion].translations[1].language_code,
              )
            }
          >
            <SpeakButton speakActive={speakActive} />
          </button>
        </div>

        <p className={styles["quiz-card__subtitle"]}>{t("HEAR_QUIZ.INSTRUCTION")}</p>

        <div className={styles["hint-container"]}>
          <div
            className={`${styles["hide-hint"]} ${hint ? styles["show-hint"] : ""}`}
          >
            {quiz?.concepts[currentQuestion].translations[1].tip === "" ? (
              <p className={styles["hint-text"]}>
                {t("HEAR_QUIZ.NO_HINT")}
              </p>
            ) : (
              <p className={styles["hint-text"]}>
                {quiz?.concepts[currentQuestion].translations[1].tip}
              </p>
            )}
          </div>
        </div>

        <form className={styles["quiz-card__form"]}>
          <label htmlFor="translation" className={styles["quiz-card__label"]}>
            {t("HEAR_QUIZ.ANSWER_LABEL")}
          </label>

          <div className={styles["quiz-card__input-wrapper"]}>
            <input
              id="translation"
              name="answer"
              value={formData.answer}
              onChange={handleAnswer}
              type="text"
              placeholder={t("HEAR_QUIZ.ANSWER_PLACEHOLDER")}
              className={styles["quiz-card__input"]}
              autoComplete="off"
            />
            <button
              type="button"
              className={styles["quiz-card__help"]}
              aria-label={t("WEBSITE.EXAMPLES.HINT")}
              onClick={() => setHint((prev) => !prev)}
              title={t("HEAR_QUIZ.SHOW_HINT")}
            >
              ?
            </button>
          </div>
          <button
            type="button"
            className={`main-quiz-button ${styles["play-button"]}`}
            onClick={adjustCurrentQuestion}
            disabled={formData.answer.length < 2}
          >
            <span>{t("WEBSITE.EXAMPLES.LEARN_NEXT")}</span>
          </button>
        </form>
      </div>
    </section>
  );
}

export default HearQuiz;
