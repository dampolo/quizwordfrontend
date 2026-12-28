import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import styles from "./multiple-choice-quiz.module.scss";
import useQuiz from "@quizword/shared/quiz/useQuiz";
import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

function MultipleChoiceQuiz() {
  const { t } = useTranslation();
  const { getMultipleChoiceQuiz, postQuizAnswers } = useQuiz();
  const { id } = useParams();
  const [quiz, setQuiz] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") === "true";
  const language = searchParams.get("language");
  const reverse = searchParams.get("reverse") === "true";

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const concepts = quiz?.concepts ?? [];
  const currentConcept = concepts[currentQuestionIndex];
  const questionTranslations = currentConcept?.translations;

  const [formData, setFormData] = useState({
    answer: "",
  });

  function handleAnswer(event, option) {
    const answer = event.currentTarget.value;
    setSelectedOption(option);
    setFormData((previous) => ({ ...previous, answer }));
    console.log(answer);
    
  }

  function cancel() {
    if (redirect) {
      navigate(`/my-quiz/all-quizzes?language=${language}`);
    } else {
      navigate(`/my-quiz/${id}/all-quiz-words`);
    }
  }

  async function adjustCurrentQuestion() {
    if (!currentConcept || !formData.answer || isSubmitting) return;

    const updatedAnswers = [
      ...answers,
      { id: currentConcept.id, answer: formData.answer },
    ];

    
    if (currentQuestionIndex === concepts.length - 1) {
      setIsSubmitting(true);
      let payload = {
          direction:  reverse ? "REVERSE" : "FORWARD",
          answers: updatedAnswers,
        }
      try {
        const result = await postQuizAnswers(id, payload );
        navigate(`/my-quiz/${id}/quiz-results?language=${language}&redirect=true$reverse=${reverse}`, { state: result });
      } catch (error) {
        const message = error.message === "Quiz submission failed" ? "" : error.message;
        toast.error(message || t("HEAR_QUIZ.SUBMIT_ERROR"));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setAnswers(updatedAnswers);
    setCurrentQuestionIndex((previousIndex) => previousIndex + 1);
    setSelectedOption(null);
    setFormData({ answer: "" });
  }

  const showLoadError = useEffectEvent((error) => {
    toast.error(
      error.response?.message ?? error.response?.detail ?? t("HEAR_QUIZ.LOAD_ERROR"),
    );
  });

  useEffect(() => {
    async function loadData() {
      try {
        const quizData = await getMultipleChoiceQuiz(id, language, reverse);

        setQuiz(quizData);
        setCurrentQuestionIndex(0);
        setAnswers([]);
        setSelectedOption(null);
        setFormData({ answer: "" });
        console.log(quizData);
        
      } catch (error) {
        showLoadError(error);
      }
    }
    loadData();
  }, [id, language]);

  return (
    <section className="play-quiz">
      <div className={styles.quiz} aria-label={t("MULTIPLE_CHOICE_QUIZ.TITLE")}>
        <header className={styles.header}>
          <div>
            <div id="multiple-choice-prompt" className={styles.prompt}>
              <span>{t("MULTIPLE_CHOICE_QUIZ.PROMPT")}</span>
            </div>
            <div className={styles.word}>
              <h1>{questionTranslations?.[0]?.word}</h1>
              <button
                className={styles.audio}
                type="button"
                aria-label={t("WEBSITE.EXAMPLES.PLAY_AUDIO")}
              >
                <img src="/assets/hear.svg" alt="" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={cancel}
            className={styles["quiz-card__cancel"]}
          >
            <img width={25} height={25} src="/assets/xbox.svg" alt={t("WEBSITE.EXAMPLES.CLOSE")} />
          </button>
        </header>

        <fieldset
          disabled={isSubmitting}
          className={styles.choices}
          aria-labelledby="multiple-choice-prompt"
        >
          <label className={styles.choice}>
            <span className={styles.letter} aria-hidden="true">
              A
            </span>
            <span>
              <strong>{questionTranslations?.[1]?.word}</strong>
            </span>
            <input
              className={styles.radio}
              onChange={(event) => handleAnswer(event, "A")}
              type="radio"
              name="multiple-choice-answer"
              value={questionTranslations?.[1]?.word ?? ""}
              checked={selectedOption === "A"}
              disabled={!questionTranslations?.[1]?.word}
            />
          </label>
          <label className={styles.choice}>
            <span className={styles.letter} aria-hidden="true">
              B
            </span>
            <span>
              <strong>{questionTranslations?.[2]?.word}</strong>
            </span>
            <input
              className={styles.radio}
              onChange={(event) => handleAnswer(event, "B")}
              type="radio"
              name="multiple-choice-answer"
              value={questionTranslations?.[2]?.word ?? ""}
              checked={selectedOption === "B"}
              disabled={!questionTranslations?.[2]?.word}
            />
          </label>
          <label className={styles.choice}>
            <span className={styles.letter} aria-hidden="true">
              C
            </span>
            <span>
              <strong>{questionTranslations?.[3]?.word}</strong>
            </span>
            <input
              className={styles.radio}
              onChange={(event) => handleAnswer(event, "C")}
              type="radio"
              name="multiple-choice-answer"
              value={questionTranslations?.[3]?.word ?? ""}
              checked={selectedOption === "C"}
              disabled={!questionTranslations?.[3]?.word}
            />
          </label>
          <label className={styles.choice}>
            <span className={styles.letter} aria-hidden="true">
              D
            </span>
            <span>
              <strong>{questionTranslations?.[4]?.word}</strong>
            </span>
            <input
              className={styles.radio}
              onChange={(event) => handleAnswer(event, "D")}
              type="radio"
              name="multiple-choice-answer"
              value={questionTranslations?.[4]?.word ?? ""}
              checked={selectedOption === "D"}
              disabled={!questionTranslations?.[4]?.word}
            />
          </label>
        </fieldset>

        <footer className={styles.actions}>
          <button type="button" className={styles.hint}>
            <span aria-hidden="true">💡</span> {t("HEAR_QUIZ.SHOW_HINT")}
          </button>
          <div className={styles.answerActions}>
            <button
              type="button"
              className="main-quiz-button"
              disabled={!formData.answer || isSubmitting}
              onClick={adjustCurrentQuestion}
            >
              {
                t(currentQuestionIndex === concepts.length - 1 ? "WEBSITE.EXAMPLES.CHECK" : "WEBSITE.EXAMPLES.LEARN_NEXT")
              }
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}

export default MultipleChoiceQuiz;
