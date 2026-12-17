//TODO move appcheck to the app.ts api
import app from './app';
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
} from "firebase/app-check";

import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  HarmBlockThreshold,
  HarmCategory,
  Schema
} from "firebase/ai";

const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
];
const generationConfig = {
  maxOutputTokens: 1024
};
const tokenLimit = 4_000;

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

const quizSchema = Schema.object({
  properties: {
    questions: Schema.array({
      items: Schema.object({
        properties: {
          content: Schema.string(),
          answer: Schema.integer(),
          choices: Schema.array({
            items: Schema.object({
              properties: {
                index: Schema.integer(),
                content: Schema.string(),
                reasoning: Schema.string()
              }
            })
          })
        }
      })
    })
  }
})

const model = getGenerativeModel(ai, {
  model: "gemini-3.5-flash-lite",
  safetySettings: safetySettings,
  systemInstruction: import.meta.env.VITE_GEN_INSTRUCTIONS,
  generationConfig: generationConfig
});

const chats: Record<string, any> = {};

const getChat = (index: string, history: Array<any> = []) => {
  var chat: any = chats[index];
  if (!chat) {
    chat = model.startChat({
      history: history
    });
    chats[index] = chat;
  }
  return chat;
}

export async function sendReq(index: string, history: any, prompt: string) {
  const chat: any = getChat(index, history);
  try {
    const tokens = await model.countTokens(prompt);
    if (tokens.totalTokens > tokenLimit) {
      throw "Request is too long, could not generate."
    }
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
    const tokens = await model.countTokens(prompt);
    if (tokens.totalTokens > tokenLimit) {
      throw "Request is too long, could not generate."
    }
    const result = await chat.sendMessageStream(prompt);
    return result.stream;
  } catch (e) {
    console.error(e);
    throw e;
  }
}

export async function reqQuiz(prompt: string) {
  try {
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [{ type: 'text', text: prompt }]
        }
      ],
      systemInstruction: import.meta.env.VITE_QUIZ_INSTRUCTIONS,
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: quizSchema as any,
      },
    });

    return result.response.text();
  } catch (e) {
    console.error(e);
    return;
  }
}

export async function reqGuide(prompt: string) {
  try {
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [{ type: 'text', text: prompt }]
        }
      ],
      systemInstruction: import.meta.env.VITE_GUIDE_INSTRUCTIONS,
      generationConfig: generationConfig
    });
    return result.response.text();
  } catch (e) {
    console.error(e);
    return;
  }
}

export async function createTitle(prompt: string) {
  console.log(import.meta.env.VITE_TITLE_INSTRUCTIONS)
  try {
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [{ type: 'text', text: prompt }]
        }
      ],
      systemInstruction: import.meta.env.VITE_TITLE_INSTRUCTIONS,
      generationConfig: generationConfig
    })
    return result.response.text();
  } catch (e) {
    console.error(e);
    return null;
  }
}