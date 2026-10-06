import { Routes, Route } from 'react-router-dom'
import { useState, useEffect } from 'react';
import { appCheck } from './api/helper'
import { getToken } from 'firebase/app-check';
import Verification from './Verification.js'
import Chat from './Chat.js';


export default function App() {
    const [isVerified, setIsVerified] = useState(false);
    useEffect(() => {
        const check = async () => {
            try {
                await getToken(appCheck, false);

                setIsVerified(true);
            } catch (e) {
                console.error(e);
            }
        }
        check();
    }, []);

    if (!isVerified) {
        return <Verification />;
    }
    return (
        <Routes>
            <Route path="/" element={<Chat />} />
        </Routes>
    )
}