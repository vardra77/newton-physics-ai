import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_API_URL,
  authDomain: "aiphysicslearning.firebaseapp.com",
  projectId: "aiphysicslearning",
  storageBucket: "aiphysicslearning.firebasestorage.app",
  messagingSenderId: "556225287104",
  appId: "1:556225287104:web:0187c8c057438020426e25",
};

export default initializeApp(firebaseConfig);