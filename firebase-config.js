// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBMV9Yeg5wdooD5LKLUYXnFOWkQ4HQe5zE",
  authDomain: "extreme-high-school.firebaseapp.com",
  projectId: "extreme-high-school",
  storageBucket: "extreme-high-school.firebasestorage.app",
  messagingSenderId: "291070434806",
  appId: "1:291070434806:web:b8cd3b6ed4acba9362bbd7"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
