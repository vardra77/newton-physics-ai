//TODO move appcheck to the app.ts api
import app from './app';
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { getAI, GoogleAIBackend, getTemplateGenerativeModel, type Content } from "firebase/ai";

// Constants
const IDS: Record<string, string> = {
  quiz: 'quiz-instructions',
  message: 'general-instructions',
  title: 'title-instructions'
}

if (import.meta.env.DEV) {
  (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

export const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider(
    import.meta.env.VITE_CAPTCHA_KEY
  ),
  isTokenAutoRefreshEnabled: true,
});

const ai = getAI(app, {
  backend: new GoogleAIBackend(),
});

const model = getTemplateGenerativeModel(ai);
const chats: Record<string, any> = {};

const getUserTurn = (prompt: string): Content => {
  return {
    role: 'user',
    parts: [{ type: 'text', text: prompt }]
  };
}

const getChat = (index: string, history: Content[]) => {
  var chat: any = chats[index];
  if (!chat) {
    chat = model.startChat({
      templateId: IDS.message,
      templateVariables: {},
      history
    })
    chats[index] = chat;
  }
  console.log(chat);
  return chat;
}

export async function sendReq(index: string, history: any, prompt: string) {
  const chat: any = getChat(index, history);
  try {
    const result = await chat.sendMessage(prompt);
    return result.response;
  } catch (e) {
    console.error(e);
    throw e;
  }
}

export async function streamReq(index: string, history: any, prompt: string) {
  const chat: any = getChat(index, history);
  try {    
    const result = await chat.sendMessageStream(prompt);
    return result.stream;
  } catch (e) {
    console.error(e);
    throw e;
  }
}

export async function genContent(prompt: string, type: string = 'message') {
  console.log(type);
  const id: string = IDS[type];
  try {
    const result = await model.generateContent({
      templateId: id,
      templateVariables: {
        message: prompt
      },
    });
    return result.response.text();
  } catch (e) {
    console.error(e);
  }
}