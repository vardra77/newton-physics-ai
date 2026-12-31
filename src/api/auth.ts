import app from './app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import type { UserCredential } from "firebase/auth"
import { setData } from './store';
import { CreateQuota } from './quota';

export const auth = getAuth(app);

export function getUser() {
    return auth.currentUser;
}

export async function CreateUser(email: string, password: string) {
    try {
        const creds: UserCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        )

        await creds.user.getIdToken(true);

        const path = `Users/${creds.user.uid}/quota`
        await setData(CreateQuota("msg"), `${path}/messages`);
        await setData(CreateQuota("gen"), `${path}/generation`);

        return creds;
    } catch(e) {
        console.error(e);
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
        console.error(e);
    }
}

export async function signUserOut() {
    try {
        await signOut(auth);
    } catch(e) {
        console.error(e);
    }
}