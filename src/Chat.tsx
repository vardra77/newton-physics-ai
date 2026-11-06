import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import "./styles/Chat.css";
import { streamReq, createTitle } from './api/helper';
import { createChat, getUserChats, updateChatHistory } from './api/chat';
import type { Content } from "firebase/ai";
import { signUserOut, getUser } from './api/auth.js';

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

type Chat = {
    id: string,
    messages: Content[],
    name: string
}

function Chat() {
    const navigate = useNavigate();
    const [inputBody, setInputBody] = useState("");
    const [isLoading, setIsLoading] = useState(false)
    const [initialized, setInitialized] = useState(false);
    const [messages, setMessages] = useState<Content[]>([]);
    const [chats, setChats] = useState<Chat[]>([]);
    const [current, setCurrent] = useState<number | null>(null);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");
    const user = getUser();

    const handleLogout = async () => {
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

    const onNewChat = () => {
        setInputBody("");
        setMessages([]);
        setCurrent(null);
    }

    const selectTemplate = (prompt: string) => {
        onNewChat();
        setInputBody(prompt);
    }

    const openChat = async (index: number) => {
        if (current == index) return;
        if (chats.length == 0) return;

        const data: Chat = chats[index];
        if (!data) return;

        setMessages(data.messages);
        setCurrent(index)
    }

    const onSubmit = async (event: any) => {
        event.preventDefault();

        const msg = inputBody.trim();
        if (isLoading || !msg) return;

        const tempName = `${msg.slice(0, 6)}...`;

        const userMessage: Content = {
            role: 'user',
            parts: [{ type: 'text', text: msg }]
        };

        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);
        setInputBody("");
        setIsLoading(true);

        let targetIndex = current;
        let newChatList = [...chats];

        if (targetIndex === null) {
            const placeholderChat: Chat = {
                id: 'temp',
                name: tempName,
                messages: updatedMessages
            };
            newChatList = [placeholderChat, ...chats];
            targetIndex = 0;

            setChats(newChatList);
            setCurrent(targetIndex);
        } else {
            newChatList = newChatList.map((chat, index) =>
                index === targetIndex ? { ...chat, messages: updatedMessages } : chat
            );
            setChats(newChatList);
        }

        try {
            const stream = await streamReq("Test", messages, msg);

            let loaded = "";

            const helperMessage: Content = {
                role: 'model',
                parts: [{ type: 'text', text: "" }]
            };

            updatedMessages.push(helperMessage);
            setMessages([...updatedMessages]);

            for await (const chunk of stream) {
                loaded += chunk.text();

                helperMessage.parts[0] = { type: 'text', text: loaded };

                setMessages([...updatedMessages]);
            }

            if (current === null) {
                const chatName = await createTitle(msg);
                const data = await createChat(user?.uid || "", chatName || tempName, updatedMessages);
                if (!data) return;

                setChats(prevChats =>
                    prevChats.map((chat, index) => (index == targetIndex ? data : chat))
                );

            } else {
                const id = chats[current]?.id;
                await updateChatHistory(user?.uid || "", id,
                    userMessage,
                    {
                        role: 'model',
                        parts: [{ type: 'text', text: loaded }]
                    });
            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const load = async () => {
            if (!user) return;
            try {
                const chats = await getUserChats(user?.uid); //TODO rewrite the getuserChats method to only return ids
                setChats(chats || []);
                setInitialized(true);
            } catch (e) {
                console.error(e);
            }
        }
        load();
    }, [user])

    if (!initialized) {
        return (
            <div>
                <i className="fa-solid fa-atom" />
            </div>
        )
    }

    return (
        <>
            <title>Newton-Physics.AI</title>
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.3.1/css/all.min.css" integrity="sha512-QeR2VH+lsBE5LSAe1Q5EnTBbe7XTBubt8dG93Y7gidSgdMCr8nVqKcfKAMyN96SV8KDbZVTDXChatu5G2KQGzg==" crossOrigin="anonymous" referrerPolicy="no-referrer"></link>
            <div className="liquid-layer">
                <div className="orb"></div>
            </div>
            <nav className="sidebar">
                <span aria-hidden="true" className="header-logo" onClick={() => { navigate("/") }}>
                    <h6><i className="fa-solid fa-atom" /> Newton-Physics.AI</h6>
                </span>
                <button className="chat-btn" onClick={onNewChat}>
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
                                onClick={handleLogout}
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

            <main className="workspace" id="mainWorkspace">
                <div className="landing-content" id="landingUI">
                    <div className="hero-text">
                        <h1>Newton-Physics.AI <span>Learn Physics</span></h1>
                    </div>
                    <div className="action-grid">

                        {templates.map((temp, index) => {
                            return (
                                <div key={index} onClick={() => { selectTemplate(temp.prompt) }} className="action-card">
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
                                if (part.type !== "text") return null;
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
                            })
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
