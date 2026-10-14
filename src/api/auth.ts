import app from './app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";

export const auth = getAuth(app);

export function GetUser() {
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