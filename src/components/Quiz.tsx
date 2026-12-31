import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import "../styles/Quiz.css";

type QuizChoice = {
    index: number,
    content: string,
    reasoning: string
}

type QuizQuestion = {
    content: string,
    answer: number,
    choices: QuizChoice[]
}

type QuizOutput = {
    type: 'quiz',
    title: string,
    questions: QuizQuestion[]
}

export function ParseQuiz(input: string): QuizOutput | null {
    try {
        const parsed: QuizOutput = JSON.parse(input);
        return parsed;
    } catch {
        return null;
    }
}

export function Quiz({ quiz }: { quiz: QuizOutput }) {
    const [answers, setAnswers] = useState<Record<number, number>>({});
    const [questionIndex, setQuestionIndex] = useState(0);
    const [activeExplanation, setActiveExplanation] = useState<{ question: QuizQuestion; choice: QuizChoice } | null>(null);
    const closeButton = useRef<HTMLButtonElement>(null);

    const questions = quiz.questions;
    const question = questions[questionIndex];

    const selectedIndex = answers[questionIndex];
    const selectedChoice = question.choices.find(choice => choice.index === selectedIndex);
    const correctChoice = question.choices.find(choice => choice.index === question.answer);

    const move = (dir: number) => {
        const lastIndex = questions.length - 1;
        var next = questionIndex + dir;
        if (next > lastIndex) {
            next = 0;
        } else if (next < 0) {
            next = lastIndex;
        }

        setQuestionIndex(next);
    }

    useEffect(() => {
        if (!activeExplanation) return;
        closeButton.current?.focus();
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setActiveExplanation(null);
        };
        window.addEventListener('keydown', closeOnEscape);
        return () => window.removeEventListener('keydown', closeOnEscape);
    }, [activeExplanation]);

    return (
        <section className="quiz-output" aria-label="Interactive quiz">
            <header className="quiz-header">
                <span className="quiz-eyebrow">KNOWLEDGE CHECK</span>
                <h2>{quiz.title || "Physics quiz"}</h2>
                <p>{quiz.questions.length} {quiz.questions.length === 1 ? 'question' : 'questions'}</p>
            </header>
            <article className="quiz-question">
                <div className="quiz-question-title">
                    <span className="quiz-question-number">{String(questionIndex + 1).padStart(2, '0')}</span>
                    <div className="quiz-question-text">
                        <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {question.content}
                        </ReactMarkdown>
                    </div>
                </div>
                <div className="quiz-choices">
                    {question.choices.map((choice, choiceIndex) => {
                        const isSelected = selectedIndex === choice.index;
                        const isCorrect = choice.index === question.answer;
                        const resultClass = selectedIndex === undefined
                            ? ''
                            : isCorrect ? ' is-correct' : isSelected ? ' is-incorrect' : '';

                        return (
                            <button
                                className={`quiz-choice${resultClass}`}
                                type="button"
                                key={choice.index}
                                disabled={selectedIndex !== undefined}
                                aria-pressed={isSelected}
                                onClick={() => setAnswers(current => ({ ...current, [questionIndex]: choice.index }))}
                            >
                                <span className="quiz-choice-letter">{String.fromCharCode(65 + choiceIndex)}</span>

                                <span className="quiz-choice-content">
                                    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                                        {choice.content}
                                    </ReactMarkdown>
                                </span>
                                {selectedIndex !== undefined && isCorrect && <i className="fa-solid fa-check" aria-hidden="true" />}
                                {isSelected && !isCorrect && <i className="fa-solid fa-xmark" aria-hidden="true" />}
                            </button>
                        )
                    })}
                </div>
                {selectedChoice && (
                    <div className={`quiz-feedback${selectedChoice.index === question.answer ? ' is-correct' : ' is-incorrect'}`} role="status">
                        <span>
                            {selectedChoice.index === question.answer
                                ? 'That’s right!'
                                : `Not quite. The correct answer is ${String.fromCharCode(65 + question.choices.findIndex(choice => choice.index === question.answer))}.`}
                        </span>
                        {correctChoice && (
                            <button
                                type="button"
                                onClick={() => setActiveExplanation({
                                    question,
                                    choice: selectedChoice.index === question.answer ? selectedChoice : correctChoice
                                })}
                            >
                                View reasoning
                                <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
                            </button>
                        )}
                    </div>
                )}
                <div className="quiz-arrow-buttons">
                    <button className="quiz-arrow-button" type="button" aria-label="Previous question" onClick={() => move(-1)}>
                        <i className="fa-solid fa-circle-arrow-left" aria-hidden="true"></i>
                    </button>
                    <div className="quiz-dots">
                        {Array.from({ length: questions.length }, (_, index) => {
                            return (
                                <button
                                    key={index}
                                    className={`quiz-dot-button${questionIndex === index ? ' is-active' : ''}`}
                                    type="button"
                                    aria-label={`Go to question ${index + 1}`}
                                    aria-current={questionIndex === index ? 'step' : undefined}
                                    onClick={() => setQuestionIndex(index)}
                                >
                                    <i className={questionIndex === index ? "fa-solid fa-circle" : "fa-regular fa-circle"} aria-hidden="true"></i>
                                </button>
                            )
                        })}
                    </div>
                    <button className="quiz-arrow-button" type="button" aria-label="Next question" onClick={() => move(1)}>
                        <i className="fa-solid fa-circle-arrow-right" aria-hidden="true"></i>
                    </button>
                </div>
            </article>
            {activeExplanation && (
                <div className="quiz-modal-backdrop" onClick={() => setActiveExplanation(null)}>
                    <section
                        className="quiz-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="quiz-modal-title"
                        onClick={event => event.stopPropagation()}
                    >
                        <button
                            ref={closeButton}
                            className="quiz-modal-close"
                            type="button"
                            aria-label="Close reasoning"
                            onClick={() => setActiveExplanation(null)}
                        >
                            <i className="fa-solid fa-xmark" aria-hidden="true" />
                        </button>
                        <span className="quiz-eyebrow">THE REASONING</span>
                        <h2 id="quiz-modal-title">Let’s break it down</h2>
                        <div className="quiz-modal-question">
                            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                                {activeExplanation.question.content}
                            </ReactMarkdown>
                        </div>
                        <div className="quiz-modal-answer">
                            <span className="quiz-modal-answer-label">Correct answer</span>
                            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                                {activeExplanation.choice.content}
                            </ReactMarkdown>
                        </div>
                        <div className="quiz-modal-reasoning">
                            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                                {activeExplanation.choice.reasoning}
                            </ReactMarkdown>
                        </div>
                    </section>
                </div>
            )}
        </section>
    );
}