import useQuiz from "../../../../context/quiz/useQuiz";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";

import styles from "./all-quiz-words.module.scss";
import useDialog from "../../../../context/dialog/useDialog";
import BackButton from "../../../../components/BackButton/BackButton";
import PreLoader from "../../../../components/PreLoader/PreLoader";
import { toast } from "react-toastify";

function AllQuizWords() {
  const {
    getQuizWords,
    deleteQuiz,
    getAttemptQuizScore,
    getAttemptDetails,
  } = useQuiz();
  const { openDialog } = useDialog();
  const { id } = useParams();
  const navigate = useNavigate();
  const previewQuizRef = useRef(null);
  const [attempts, setAttempts] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [details, setDetails] = useState([]);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [vocabularyDetails, setVocabularyDetails] = useState(false);
  const [loadingWords, setLoadingWords] = useState(false)
  const [loading, setLoading] = useState(false)


  async function deleteCurrentQuiz() {
    try {
      await deleteQuiz(id);
      toast.success(`Quiz "${quiz?.quiz_name}" wurde entfernt!`);
      navigate("/my-quiz/all-quizzes/");
    } catch (error) {
      console.error(error);
    }
  }

  function handleDelete() {
    openDialog({
      title: "Quiz löschen?",
      description: "Diese Aktion kann nicht rückgängig gemacht werden.",
      confirmText: "Löschen",
      cancelText: "Abbrechen",
      onConfirm: deleteCurrentQuiz,
    });
  }

  async function handleAttemptDetails(id) {
    setLoadingWords(true);

    try {
      const data = await getAttemptDetails(id);
      setDetails(data.answers);
      setVocabularyDetails(true);

      setSelectedAttempt(data);
    } catch (err) {
      console.log(err);
    } finally{
      setLoadingWords(false)
    }
  }

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const [quizData, attemptsData] = await Promise.all([
          getQuizWords(id),
          getAttemptQuizScore(id),
        ]);
        setQuiz(quizData);
        setAttempts(attemptsData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false)
      }
    }

    loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="show-container">
        <PreLoader />
      </div>
    );
  }

  return (
    <section className={styles["all-quiz-words"]}>
      <BackButton
        to={`/my-quiz/all-quizzes?language=${quiz?.target_language}`}
      />

      <div className={styles["all-quiz-words__header"]}>
        <div>
          <h1>Quiz: {quiz?.quiz_name}</h1>
          <p>
            Organize and track your learning progress. Manage definitions,
            categories, and review schedules for all your saved expressions.
          </p>
        </div>

        <div className={styles["quiz-actions"]}>
          <div className={styles["action-button"]}>
            <Link
              className={styles["quiz-action"]}
              to={`/my-quiz/${id}/learn-quiz?language=${quiz?.target_language}`}
            >
              <img src="/assets/learn-quiz.svg" alt="" width={40} height={40} />
              <span>Lernen</span>
            </Link>
            <Link
              className={styles["quiz-action"]}
              to={`/my-quiz/${id}/play-quiz?language=${quiz?.target_language}`}
            >
              <img src="/assets/write.svg" alt="" width={40} height={40} />
              <span>Test schreiben</span>
            </Link>
            <button
              className={styles["quiz-action"]}
              type="button"
                onClick={() => previewQuizRef.current?.showModal()}
            >
              <img src="/assets/preview-quiz.svg" alt="" width={40} height={40} />
              <span>Vorschau</span>
            </button>
            <Link
              className={styles["quiz-action"]}
              to={`/my-quiz/${id}/flip-card-quiz?language=${quiz?.target_language}`}
            >
              <img src="/assets/flip-card.svg" alt="" width={40} height={40} />
              <span>Karteikarten</span>
            </Link>
            <Link
              className={styles["quiz-action"]}
              to={`/my-quiz/${id}/multiple-choice-quiz?language=${quiz?.target_language}&redirect=true&reverse=false`}
            >
              <img src="/assets/multiple-choice.svg" alt="" width={40} height={40} />
              <span>Multiple Choice</span>
            </Link>
          </div>
          <div className={styles["action-button"]}>
            <Link
              className={styles["quiz-action"]}
              to={`/my-quiz/${id}/word-audio-loop?language=${quiz?.target_language}`}
            >
              <img src="/assets/repead.svg" alt="" width={40} height={40} />
              <span>Lernen und hören</span>
            </Link>
            <Link
              className={styles["quiz-action"]}
              to={`/my-quiz/${id}/hear-quiz?language=${quiz?.target_language}`}
            >
              <img src="/assets/hear.svg" alt="" width={40} height={40} />
              <span>Hören</span>
            </Link>
            <Link
              className={styles["quiz-action"]}
              to={`/my-quiz/${id}/flip-card-quiz-reverse?language=${quiz?.target_language}`}
            >
              <img src="/assets/flip-card-reverse.svg" alt="" width={40} height={40} />
              <span>Karteikarten rückwärts</span>
            </Link>
            <Link
              className={styles["quiz-action"]}
              to={`/my-quiz/${id}/word-audio-loop-reverse?language=${quiz?.target_language}`}
            >
              <img src="/assets/repead-reverse.svg" alt="" width={40} height={40} />
              <span>Lernen und hören rückwärts</span>
            </Link>
            <Link
              className={styles["quiz-action"]}
              to={`/my-quiz/${id}/multiple-choice-quiz?language=${quiz?.target_language}&redirect=true&reverse=true`}
            >
              <img src="/assets/multiple-choice-reverse.svg" alt="" width={40} height={40} />
              <span>Umgekehrte Multiple Choice</span>
            </Link>
          </div>
        </div>
      </div>

      <dialog
        ref={previewQuizRef}
        className={styles["preview-quiz"]}
        aria-labelledby="quiz-words-preview-title"
      >
        <button
          type="button"
          className={styles["preview-quiz__close"]}
          aria-label="Vorschau schließen"
          onClick={() => previewQuizRef.current?.close()}
        >
          <img src="/assets/xbox.svg" alt="" width={25} height={25} />
        </button>
        <h2 id="quiz-words-preview-title">Wort & Übersetzung</h2>
        {quiz?.concepts?.map((concept) => (
          <div className={styles["preview-quiz__word"]} key={concept.id}>
            <strong>{concept.translations[0]?.word}</strong>
            <span> » </span>
            <span>{concept.translations[1]?.word}</span>
          </div>
        ))}
      </dialog>

      <div className={styles["word-list-attempt"]}>
        <div className={styles["list-head-attempt"]}>
          <div className={styles["rank"]}>Rang</div>
          <div className={styles["word"]}>Wort & Übersetzung</div>
          <div className={styles["category"]}>Kategorie</div>
          <div className={styles["actions"]}>Aktionen</div>
        </div>

        {quiz?.concepts.map((concept) => (
          <div className={styles["list-row-attempt"]} key={concept.id}>
            <div className={styles["rank"]}>
              #{concept.translations[1].rank}
            </div>

            <div className={styles["word"]}>
              <h3>{concept.translations[0].word}</h3>
              <span>»</span>
              <p>{concept.translations[1].word}</p>
            </div>

            <div className={styles["category"]}>
              <span
                className={`${styles["badge"]} ${styles[concept.translations[1].category_name] || ""}`}
              >
                {concept.translations[1].category_name}
              </span>
            </div>

            <div className={styles["actions"]}>
              <Link
                to={`/my-quiz/${concept.id}/edit-word?target-word=${concept.translations[1].id}&language=${concept.translations[1].language}`}
              >
                <img src="/assets/edit.svg" alt="edit" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* ATTEMPTS */}
      <div className={styles["attempt-list"]}>
        <div className={styles["list-head-score"]}>
          <div>Punktzahl</div>
          <div>Richtung</div>
          <div>Datum</div>
          <div>Einzelheiten</div>
        </div>

        {attempts.length === 0 ? (
          <p>Du hast bis jetzt keine Quize gemacht.</p>
        ) : (
          attempts.map((attempt) => (
            <div className={styles["list-row-score"]} key={attempt.id}>
              <div className={styles["rank"]}>#{attempt.score}</div>

              <div className={styles["word"]}>
                <span>{attempt.direction}</span>
              </div>

              {/* to={`/my-quiz/${word.id}/edit-word`} */}
              <div>
                {new Date(attempt.finished_at).toLocaleString("de-DE", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })}
              </div>
              <button
                onClick={() => handleAttemptDetails(attempt.id)}
                className={styles["actions"]}
              >
                🔍
              </button>
            </div>
          ))
        )}
      </div>

      {/* ATTEMPTS ENDE */}

      {/* DEATAILS */}
      <section
        className={`${styles["vocabulary-details"]} ${
          vocabularyDetails ? styles["show-vocabulary-details"] : ""
        }`}
      >
        <div className={styles["vocabulary-card"]}>
          <div className={styles["card-header"]}>
            <h3>Vocabulary details</h3>
            {selectedAttempt && (
              <span>
                {new Date(selectedAttempt.started_at).toLocaleString("de-DE", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
            <span className={styles["badge"]}>
              {details.length} Words Total
            </span>
          </div>

          <div className={styles["table"]}>
            <button
              type="button"
              onClick={() => setVocabularyDetails(false)}
              className={styles["vocabulary-details__close"]}
            >
              <img width={25} height={25} src="/assets/xbox.svg" alt="Close" />
            </button>
            {attempts.length === 0 ? (
              <p>Du hast bis jetzt keine Quize gemacht.</p>
            ) : details.length === 0 ? (
              <p>"Klicke auf 🔍, um die Details anzuzeigen."</p>
            ) : loadingWords ? (
              <div className="show-container">
                <PreLoader />
              </div>
            ) : (
              details.map((item) => (
                <div
                  key={item.id}
                  className={`${styles["table-row"]} ${!item.is_correct ? styles["wrong"] : ""}`}
                >
                  <div className={styles["status"]}>
                    <span
                      className={`${styles["icon"]} ${item.is_correct ? styles["success"] : styles["error"]}`}
                    >
                      {item.is_correct ? "✓" : "✕"}
                    </span>
                  </div>

                  <div className={styles["column"]}>
                    <span className={styles["label"]}>Wort</span>
                    <h4>{item.source_word}</h4>
                  </div>

                  <div className={styles["column"]}>
                    <span className={styles["label"]}>Antwort</span>
                    <p className={!item.is_correct ? styles["incorrect"] : ""}>
                      {item.user_answer}
                    </p>
                  </div>

                  <div className={styles["column"]}>
                    <span className={styles["label"]}>Richtig</span>
                    <p className={styles["correct"]}>{item.correct_answer}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* DETAILS ENDE */}

      <button>
        <img onClick={handleDelete} src="/assets/trash.svg" alt="delete" />
      </button>
    </section>
  );
}

export default AllQuizWords;
