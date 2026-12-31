import app from "./app";
import { getFirestore, doc, setDoc, getDoc, updateDoc, getDocs, collection } from "firebase/firestore";

export const db = getFirestore(app);
//TODO rewrite some api stuff
export async function setData(data: any, path: string) {
    const ref = doc(db, path);
    if (!ref) {
        console.error("Invalid ref!");
        return;
    };

    try {
        await setDoc(
            ref,
            data
        );
        return { ...data, id: ref.id };
    } catch (e) {
        console.error(e);
    }
}

export async function getData(store: string, docId: string) {
    const ref = doc(db, store, docId);
    if (!ref) {
        console.error("Invalid ref!");
        return;
    };

    try {
        return await getDoc(ref);
    } catch (e) {
        console.error(e);
    }
}

export async function updateData(updates: any, store: string, id: string) {
    const ref = doc(db, store, id);
    if (!ref) return;

    try {
        await updateDoc(ref, updates);
    } catch (e) {
        console.error(e);
        return;
    }
}

export async function getCollection(store: string) {
    const ref = collection(db, store);
    if (!ref) return;

    try {
        const querySnapshot = await getDocs(ref);

        const docs: any[] = [];
        querySnapshot.forEach(doc => {
            docs.push({ id: doc.id, ...doc.data() });
        });
        return docs;
    } catch (e) {
        console.error(e);
    }
}