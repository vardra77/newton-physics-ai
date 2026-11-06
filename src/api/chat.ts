import { getData, setData, updateData, getCollection } from './store';
import { arrayUnion } from 'firebase/firestore'
import { v4 as uuidv4 } from 'uuid'; // Import the v4 generator


const STORE = "Users";

// Create a new chat table in the users chats collection
export async function createChat(userId: string, name: string, messages: any[]) {
    if(!userId || userId == "") return;

    const data = {
        name: name,
        messages: messages
    }
    try {
       return await setData(data, `${STORE}/${userId}/chats`);
    } catch(e) {
        console.error(e);
    }
}

export async function getChatHistory(uid: string) {

}

export async function updateChatHistory(userId: string, uid: string, ...messages: any[]) {
    if(!userId || userId == "") return;
    const data = {
        messages: arrayUnion(...messages)
    }
    try {
        return await updateData(data, `${STORE}/${userId}/chats`, uid);
    } catch(e) {
        console.error(e);
    }
}

export async function getUserChats(userId: string) {
    try {
        return await getCollection(`${STORE}/${userId}/chats`)
    } catch(e) {
        console.error(e);
    }
}