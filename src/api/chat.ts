import { getData, setData, updateData, getCollection } from './store';
import { arrayUnion } from 'firebase/firestore'
import type { Content } from "firebase/ai";
import { streamReq, reqQuiz } from './helper';
import {UseToken} from './quota';
import {ParseQuiz} from '../components/Quiz'
const STORE = "Users";

/*
    Types
*/
export type Chat = {
    id: string,
    messages: Content[],
    name: string
}

export async function createChat(chatId: string, userId: string, name: string, messages: Content[]) {
    if(!userId || userId == "") return;

    const data = {
        name: name,
        messages: messages
    }
    try {
       return await setData(data, `${STORE}/${userId}/chats`, chatId);
    } catch(e) {
        console.error(e);
    }
}

export async function parseMessages(messages: any[]) {
    const parsed: any[] = [];
    messages.map((message, index) => {
        const part = message.parts[0]
        if(ParseQuiz(part.text)) {
            const newData = {
                role: message.role,
                parts: [{text: 'Quiz', type: part.type}]
            }
            parsed[index] = newData
        } else {
            parsed[index] = message
        }
    });
    return parsed;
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

export async function sendMessage(id: string, history: Content[], request: string, type: string, update: CallableFunction) {
    switch(type) {
        case 'message':
            const stream = await streamReq(id, history, request);

            let loaded = "";
            for await(const chunk of stream) {
                loaded += chunk.text();
                update(loaded);
            }
            return;
        case 'quiz': 
            const result = await reqQuiz(request);
            update(result);
            return;
    }
}

// Add method that calculates and determines if the chat is at its maximum limit