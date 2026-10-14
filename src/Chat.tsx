import { useState } from 'react';
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import "./styles/Chat.css";
import { streamReq } from './api/helper'

type Message = {
    role: 'user' | 'helper',
    message: string
}

function Chat() {
    const [inputBody, setInputBody] = useState("");
    const [isLoading, setIsLoading] = useState(false)
    const [messages, setMessages] = useState<Message[]>([]);

    const onSubmit = async (event: any) => {
        event.preventDefault();

        const msg = inputBody.trim();
        if (isLoading || !msg) return;

        setMessages((prev) => [
            ...prev,
            {
                role: 'user',
                message: msg
            }
        ]);

        setInputBody("");
        setIsLoading(true);

        try {
            const stream = await streamReq(inputBody);
            setMessages((prev) => [
                ...prev,
                {
                    role: 'helper',
                    message: "",
                },
            ]);
            var loaded = ""
            for await (const chunk of stream) {
                setIsLoading(false);
                const chunkText = chunk.text();
                loaded += chunkText;
                setMessages((prev) => {
                    const updated = [...prev];
                    const lastMsg = updated[updated.length - 1];
                    if (lastMsg?.role == 'helper') {
                        lastMsg.message = loaded;
                    }
                    return updated;
                })
            }
        } finally {
            setIsLoading(false);
        }
    }
    return (
        <>
            <title>Newton-Physics.AI</title>
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.3.1/css/all.min.css" integrity="sha512-QeR2VH+lsBE5LSAe1Q5EnTBbe7XTBubt8dG93Y7gidSgdMCr8nVqKcfKAMyN96SV8KDbZVTDXChatu5G2KQGzg==" crossOrigin="anonymous" referrerPolicy="no-referrer"></link>
            <div className="liquid-layer">
                <div className="orb"></div>
            </div>
            <nav className="sidebar">
                <span className="onboarding-brand-mark" aria-hidden="true">
                    <i className="fa-solid fa-atom" />
                </span>
                <div className="buttons-cont">
                    <div className="icon-btn"> <i className="fa-solid fa-user"></i> </div>
                    <div className="icon-btn"> <i className="fa-solid fa-gear"></i> </div>
                </div>
            </nav>

            <main className="workspace" id="mainWorkspace">
                <div className="landing-content" id="landingUI">
                    <div className="hero-text">
                        <h1>Newton-Physics.AI <span>Learn Physics</span></h1>
                    </div>
                    <div className="action-grid">
                        <div className="action-card">
                            <i className="fa-solid fa-circle-exclamation"></i>
                            <h3>Generate</h3>
                            <p>Create practice problems that can help you solidfy physics math concepts</p>
                        </div>
                        <div className="action-card">
                            <i className="fa-solid fa-feather-pointed"></i>
                            <h3>Quiz</h3>
                            <p>Create quizzes that help assess your knowledge</p>
                        </div>
                        <div className="action-card">
                            <i className="fa-solid fa-question"></i>
                            <h3>Learn</h3>
                            <p>Clarify any questions that you may have on any physiscs concept</p>
                        </div>
                    </div>
                    <div id="output">
                        {messages.map((msg, index) => (
                            <div key={index} className={`message-${msg.role}`}>
                                {msg.role == 'helper' ? (
                                    <ReactMarkdown
                                        remarkPlugins={[remarkMath]}
                                        rehypePlugins={[rehypeKatex]}
                                    >
                                        {msg.message}
                                    </ReactMarkdown>
                                ) : (
                                    <p>{msg.message}</p>
                                )}
                            </div>
                        ))}
                        {isLoading && (
                            <div className="skeleton-container" role="status" aria-label="Generating response">
                                <div className="skeleton-line" aria-hidden="true"></div>
                                <div className="skeleton-line" aria-hidden="true"></div>
                                <div className="skeleton-line" aria-hidden="true"></div>
                            </div>
                        )}
                    </div>
                    <form className="input-area" onSubmit={onSubmit}>
                        <i className="fa-solid fa-comments" style={{ color: 'var(--text-s)', fontSize: '14px' }}></i>
                        <input type="text" id="inp" placeholder="Learn physics..." value={inputBody} onChange={(e) => setInputBody(e.target.value)} disabled={isLoading} />
                        <button id="btn" type="submit" disabled={isLoading} style={{ backgroundColor: '#ffffff00', border: 'none', color: 'var(--accent)', cursor: 'pointer' }}>
                            <i className="fa-solid fa-arrow-right"></i>
                        </button>
                    </form>
                </div>
            </main>
        </>
    );
}

export default Chat;
