import app from './app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";

export const auth = getAuth(app);

export function getUser() {
    return auth.currentUser;
}

export async function CreateUser(email: string, password: string) {
    try {
        return createUserWithEmailAndPassword(
            auth,
            email,
            password
        )
    } catch(e) {
        throw(e);
    }
}

export async function SignUserIn(email: string, password: string) {
     try {
        return signInWithEmailAndPassword(
            auth,
            email,
            password
        )
    } catch(e) {
        throw(e);
    }
}

export async function signUserOut() {
    try {
        await signOut(auth);
    } catch(e) {
        throw(e);
    }
}