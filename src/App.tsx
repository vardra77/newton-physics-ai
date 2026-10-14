import { Navigate, Route, Routes } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { appCheck } from './api/helper';
import { getToken } from 'firebase/app-check';
import { auth } from './api/auth.js';

import Verification from './Verification.js';
import Chat from './Chat.js';
import Onboarding from './Onboarding.js';

export default function App() {
    const [user, setUser] = useState(auth.currentUser);
    const [isLoading, setIsLoading] = useState(true);

    function onAuthChange(state: any) {
        setUser(state);
    }

    useEffect(() => {
        const verifyApp = async () => {
            try {
                await getToken(appCheck, false);
                setIsLoading(false);
            } catch (e) {
                console.error("AppCheck failed:", e);
            }
        };

        verifyApp();

        return auth.onAuthStateChanged(onAuthChange);
    }, []);

    if (isLoading) {
        return <Verification />;
    }

    return (
        <Routes>
            <Route
                path="/signup"
                element={!user ? <Onboarding mode="signup" /> : <Navigate to="/" replace />}
            />
            <Route
                path="/login"
                element={!user ? <Onboarding mode="login" /> : <Navigate to="/" replace />}
            />

            <Route
                path="/"
                element={user ? <Chat /> : <Navigate to="/signup" replace />}
            />

            <Route
                path="*"
                element={<Navigate to={user ? "/" : "/signup"} replace />}
            />
        </Routes>
    );
}