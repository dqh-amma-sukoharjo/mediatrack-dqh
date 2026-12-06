import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Ganti isi di bawah ini dengan config yang kamu copy dari Firebase!
const firebaseConfig = {
  apiKey: "AIzaSyAzrD1uM3GMgP2oEqfed3NfmlNytmfFZdA",
  authDomain: "dqh-amma-media.firebaseapp.com",
  projectId: "dqh-amma-media",
  storageBucket: "dqh-amma-media.firebasestorage.app",
  messagingSenderId: "922354955542",
  appId: "1:922354955542:web:0d0b4757c4fc16da70cc37"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getFirestore(app);