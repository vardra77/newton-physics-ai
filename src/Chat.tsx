import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import "./styles/Chat.css";
import { genContent } from './api/helper';
import { createChat, getUserChats, updateChatHistory, sendMessage } from './api/chat';
import type { Chat } from './api/chat.js';
import type { Content } from "firebase/ai";
import { signUserOut, getUser } from './api/auth.js';
import { Quiz, ParseQuiz } from './components/Quiz.js'
import { v4 as uuidv4 } from 'uuid';
import { GetQuotaList, GetMessage, QuotaReached, UseToken, Reached } from './api/quota.js';
import type { Quata } from './api/quota.js';

/*
Message templates
*/
const templates = [
    {
        title: "Generate",
        desc: "Create practice problems that can help you solidfy physics math concepts",
        prompt: "Create a physics problem that tests newtonian physics",
        icon: "fa-solid fa-circle-exclamation"
    },
    {
        title: "Quiz",
        desc: "Create quizzes that help assess your knowledge",
        prompt: "Create a quiz that assess newtonian physics",
        icon: "fa-solid fa-feather-pointed"
    },
    {
        title: "Learn",
        desc: "Clarify any questions that you may have on any physiscs concept",
        prompt: "Explain newtonian physics to me as if I were a five year old",
        icon: "fa-solid fa-question"
    }
]

const requestTypes = [
    { value: 'message', label: 'Message / text', description: 'Ask a physics question', icon: 'fa-solid fa-comments', quota: "messages" },
    { value: 'quiz', label: 'Quiz', description: 'Test your understanding', icon: 'fa-solid fa-clipboard-question', quota: "generation" },
    // { value: 'study-guide', label: 'Study guide', description: 'Review a topic step by step', icon: 'fa-solid fa-book-open', quota: "generation" }
];

export default function Chat() {
    const containerRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const user = getUser();
    // States
    const [inputBody, setInputBody] = useState("");
    const [isLoading, setIsLoading] = useState(false)
    const [initialized, setInitialized] = useState(false);
    const [quota, setQuota] = useState<Quata[]>([]);
    const [locked, setLocked] = useState(false);
    const [messages, setMessages] = useState<Content[]>([]);
    const [chats, setChats] = useState<Chat[]>([]);
    const [current, setCurrent] = useState<number | null>(null);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const [requestError, setRequestError] = useState("");
    const [lockedMsg, setLockedMsg] = useState("");
    const [requestType, setRequestType] = useState('message');
    const [isRequestMenuOpen, setIsRequestMenuOpen] = useState(false);

    // Functions
    const getReqData = (req: string | undefined | null) => {
        req = req || requestType;
        return requestTypes.find((type) => type.value === req) ?? requestTypes[0];
    }

    const checkQuota = (req: string | undefined | null, list: Quata[] | null | undefined) => {
        list = list || quota;
        if (list.length == 0) return;

        const reqData = getReqData(req);
        const data: Quata | undefined = list.find((item) => item.name === reqData?.quota);
        if (!data) return;

        const reached = data.locked;
        if (reached) {
            setLockedMsg(
                GetMessage(data?.date) || ""
            );
        }
        setLocked(reached);
    }

    const logout = async () => {
        setIsLoggingOut(true);
        setLogoutError("");
        try {
            await signUserOut();
            navigate('/login', { replace: true });
        } catch (error) {
            setLogoutError('Unable to log out. Please try again.');
        } finally {
            setIsLoggingOut(false);
        }
    };

    const newChat = () => {
        setInputBody("");
        setMessages([]);
        setCurrent(null);
        setRequestError("");
    }

    const openChat = (index: number) => {
        if (current == index) return;
        if (chats.length == 0) return;

        const data: Chat = chats[index];
        if (!data) return;

        setMessages(data.messages);
        setCurrent(index)
        setRequestError("");
    }

    const submitReq = async (event: any) => {
        event.preventDefault();

        setInputBody("");
        setRequestError("");

        const reqData = getReqData(null);
        const [atQuota] = await QuotaReached(user?.uid || "", reqData.quota);
        if (atQuota) {
            setRequestError(`You have reached your daily limit for ${reqData.quota} please try again later`);
            return;
        }

        const msg = inputBody.trim();
        if (isLoading || !msg) return;

        const tempName = `${msg.slice(0, 6)}...`;
        const userMessage: Content = {
            role: 'user',
            parts: [{ type: 'text', text: msg }]
        };

        const originalMessages = messages;
        const updatedMessages = [...messages, userMessage];

        setMessages(updatedMessages);
        setIsLoading(true);

        let targetIndex = current;
        let newChatList = [...chats];
        let id = "";
        if (targetIndex === null) {
            const placeholderChat: Chat = {
                id: 'temp',
                name: tempName,
                messages: updatedMessages
            };
            newChatList = [placeholderChat, ...chats];
            targetIndex = 0;
            id = uuidv4();

            setChats(newChatList);
        } else {
            id = chats[targetIndex]?.id;
            newChatList = newChatList.map((chat, index) =>
                index === targetIndex ? { ...chat, messages: updatedMessages } : chat
            );
            setChats(newChatList);
        }

        try {
            const helperMessage: Content = {
                role: 'model',
                parts: [{ type: 'text', text: "" }]
            };

            updatedMessages.push(helperMessage);
            setMessages([...updatedMessages]);

            await sendMessage(id, messages, msg, requestType, (loaded: string) => {
                helperMessage.parts[0] = { type: 'text', text: loaded };
                setMessages([...updatedMessages]);
            });

            if (current === null) {
                const chatName = await genContent(msg, 'title');
                const data = await createChat(id, user?.uid || "", chatName || tempName, updatedMessages);
                if (!data) return;

                setChats(prevChats =>
                    prevChats.map((chat, index) => (index == targetIndex ? data : chat))
                );
                setCurrent(targetIndex);

            } else {
                await updateChatHistory(user?.uid || "", id, userMessage, helperMessage);
            }
            const [used, data] = await UseToken(user?.uid || "", reqData.quota);
            if (used && data) {
                const usedAll = Reached(data);
                if (usedAll) {
                    const updatedQuota = quota.map((item) =>
                        item.name === reqData.quota
                            ? { ...item, locked: usedAll }
                            : item
                    );

                    setQuota(updatedQuota);
                    checkQuota(reqData.value, updatedQuota);
                }
            }
        } catch (e) {
            console.error(e);

            setRequestError('Unable to generate a response at this time.');
            setMessages(originalMessages);
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => {
        const init = async () => {
            if (!user || initialized) return;
            try {
                const chatList = await getUserChats(user?.uid);
                setChats(chatList || []);

                const [list] = await GetQuotaList(user.uid);
                setQuota(list);

                checkQuota("messages", list);

                setInitialized(true);
            } catch (e) {
                console.error(e);
            }
        }

        init();

        const el = containerRef.current;
        if (el) {
            el.scrollTop = el.scrollHeight;
        }
    }, [user, messages]);

    if (!initialized) {
        return (
            <main className="loading-screen">
                <div className="loading-content">
                    <i className="fa-solid fa-atom" aria-hidden="true" />
                    <div
                        className="verification-status"
                        role="status"
                        aria-live="polite"
                        aria-label="Waiting for the server to verify your browser"
                    >
                        <i className="fa-solid fa-circle-notch loading-spinner" aria-hidden="true" />
                        <span>Waiting for the server...</span>
                    </div>

                    <div className="progress-track" aria-hidden="true">
                        <span className="progress-bar" />
                    </div>
                </div>
            </main>
        )
    }

    return (
        <>
            <title>Newton-Physics AI</title>
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.3.1/css/all.min.css" integrity="sha512-QeR2VH+lsBE5LSAe1Q5EnTBbe7XTBubt8dG93Y7gidSgdMCr8nVqKcfKAMyN96SV8KDbZVTDXChatu5G2KQGzg==" crossOrigin="anonymous" referrerPolicy="no-referrer"></link>
            <div className="liquid-layer">
                <div className="orb"></div>
            </div>
            <nav className="sidebar">
                <span aria-hidden="true" className="header-logo" onClick={() => { navigate("/") }}>
                    <h6><i className="fa-solid fa-atom" /> Newton-Physics AI</h6>
                </span>
                <button className="chat-btn" onClick={newChat}>
                    <h6><i className="fa-solid fa-pen-to-square" aria-hidden="true" /> New chat</h6>
                </button>
                <div className="chats-cont">
                    <div className="chats-header">
                        <h6>Chats:</h6>
                    </div>
                    {chats.map((chat, index) => (
                        <button key={index} className="chat-btn chat-title-btn" onClick={() => { openChat(index) }}>
                            <h6 className="chat-title"><span>{chat.name}</span></h6>
                        </button>
                    ))}
                </div>
                <div className="buttons-cont">
                    <div className="account-menu">
                        <button
                            className="icon-btn"
                            type="button"
                            aria-label="Account options"
                            aria-haspopup="menu"
                        >
                            <i className="fa-solid fa-user" aria-hidden="true" />
                            <h6 style={{ marginTop: 18 }}>{user?.displayName || user?.email || 'Account'}</h6>
                        </button>
                        <div className="acc-options" role="menu" aria-label="Account options">
                            <button
                                className="logout-option"
                                type="button"
                                role="menuitem"
                                onClick={logout}
                                disabled={isLoggingOut}
                            >
                                <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
                                {isLoggingOut ? 'Logging out...' : 'Log out'}
                            </button>
                            {logoutError && <p className="logout-error" role="alert">{logoutError}</p>}
                        </div>
                    </div>
                </div>
            </nav>

            <main className="workspace" id="mainWorkspace" ref={containerRef}>
                <div className="landing-content" id="landingUI">
                    <div className="hero-text">
                        <h1>Newton-Physics AI <span>Learn Physics</span></h1>
                    </div>
                    <div className="action-grid">

                        {templates.map((temp, index) => {
                            return (
                                <div key={index} onClick={() => { if (locked) return; setInputBody(temp.prompt) }} className="action-card">
                                    <i className={temp.icon}></i>
                                    <h3>{temp.title}</h3>
                                    <p>{temp.desc}</p>
                                </div>
                            )
                        })}
                    </div>
                    <div id="output">
                        {messages.map((msg) => (
                            msg.parts.map((part, i) => {
                                const quiz = msg.role === 'model' && part.type === 'text'
                                    ? ParseQuiz(part.text)
                                    : null;
                                if (quiz) {
                                    return <Quiz key={i} quiz={quiz} />;
                                }
                                if (part.type == "text" && part.text != "") {
                                    return (
                                        <div key={i} className={`message-${msg.role}`}>
                                            {msg.role == 'model' ? (
                                                <ReactMarkdown
                                                    remarkPlugins={[remarkMath]}
                                                    rehypePlugins={[rehypeKatex]}
                                                >
                                                    {part.text}
                                                </ReactMarkdown>
                                            ) : (
                                                <p>{part.text}</p>
                                            )}
                                        </div>
                                    )
                                } else {
                                    if (isLoading) {
                                        return (
                                            <div key={i} className="skeleton-container" role="status" aria-label="Generating response">
                                                <div className="skeleton-line" aria-hidden="true"></div>
                                                <div className="skeleton-line" aria-hidden="true"></div>
                                                <div className="skeleton-line" aria-hidden="true"></div>
                                            </div>
                                        )
                                    }
                                    return null;
                                }
                            })
                        ))}
                        {
                            requestError &&
                            <p className="chat-error" role="alert"><i className="fa-solid fa-circle-exclamation"></i>{requestError}</p>
                        }
                    </div>
                    <form className={`input-area ${locked ? 'input-locked' : ''}`} onSubmit={submitReq}>
                        <i className={locked ? "fa-solid fa-stopwatch" : "fa-solid fa-comments"} style={{ color: 'var(--text-s)', fontSize: '14px' }}></i>
                        <input type="text" id="inp" placeholder={locked ? lockedMsg : "Learn physics..."} value={locked ? '' : inputBody} onChange={(e) => { if (locked) return; setInputBody(e.target.value) }} disabled={isLoading || locked} />
                        <div
                            className="request-type-picker"
                            onBlur={(event) => {
                                if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                                    setIsRequestMenuOpen(false);
                                }
                            }}
                            onKeyDown={(event) => {
                                if (event.key === 'Escape') setIsRequestMenuOpen(false);
                            }}
                        >
                            <button
                                className="request-type-trigger"
                                type="button"
                                aria-label={`Request type: ${getReqData(null).label}`}
                                aria-haspopup="menu"
                                aria-expanded={isRequestMenuOpen}
                                onClick={() => setIsRequestMenuOpen((open) => !open)}
                                disabled={isLoading}
                            >
                                <i className={getReqData(null).icon} aria-hidden="true" />
                                <span>{getReqData(null).label}</span>
                                <i className={`fa-solid fa-chevron-${isRequestMenuOpen ? 'down' : 'up'} request-type-chevron`} aria-hidden="true" />
                            </button>
                            {isRequestMenuOpen && (
                                <div className="request-type-menu" role="menu" aria-label="Choose request type">
                                    {requestTypes.map((type) => (
                                        <button
                                            key={type.value}
                                            className={`request-type-option${requestType === type.value ? ' selected' : ''}`}
                                            type="button"
                                            role="menuitemradio"
                                            aria-checked={requestType === type.value}
                                            onClick={() => {
                                                setRequestType(type.value);
                                                setIsRequestMenuOpen(false);
                                                checkQuota(type.value, null);
                                            }}
                                        >

                                            <div className="request-type-option-icon">
                                                <i className={`${type.icon}`} aria-hidden="true" />
                                            </div>
                                            <span className="request-type-option-copy">
                                                <span className="request-type-option-label">{type.label}</span>
                                                <span className="request-type-option-description">{type.description}</span>
                                            </span>
                                            {requestType === type.value && <i className="fa-solid fa-check request-type-check" aria-hidden="true" />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <button id="btn" type="submit" disabled={isLoading} style={{ backgroundColor: '#ffffff00', border: 'none', color: 'var(--accent)', cursor: 'pointer' }}>
                            <i className="fa-solid fa-arrow-right"></i>
                        </button>
                    </form>
                </div>
            </main>
        </>
    );
}