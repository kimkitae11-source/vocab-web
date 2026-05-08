// firebase.js — 웹앱용 Firebase 초기화
// 폰 앱(vocab-app)의 firebase.js와 거의 같지만,
// 웹은 React Native가 아니므로 AsyncStorage 부분 없음

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// ─────────────────────────────────────────────────────────────────────────────
// 🔥 Firebase 설정값 (폰 앱과 동일! 같은 프로젝트에 연결)
// ─────────────────────────────────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyAzIwvyCznyN8HUjSgH1wVX20T02QRJpIU",
  authDomain: "my-vocabulary-561f3.firebaseapp.com",
  projectId: "my-vocabulary-561f3",
  storageBucket: "my-vocabulary-561f3.firebasestorage.app",
  messagingSenderId: "1001728806116",
  appId: "1:1001728806116:web:6c71c1ed8c414de29af0f1",
  measurementId: "G-XJKZ6GLWKC"
};

// ─────────────────────────────────────────────────────────────────────────────
// 🚀 Firebase 앱 초기화
// ─────────────────────────────────────────────────────────────────────────────
const app = initializeApp(firebaseConfig);

// ─────────────────────────────────────────────────────────────────────────────
// 🔐 Auth — 웹은 브라우저 자체 저장소(localStorage) 자동 사용
//    폰 앱처럼 별도 persistence 설정 불필요
// ─────────────────────────────────────────────────────────────────────────────
export const auth = getAuth(app);

// ─────────────────────────────────────────────────────────────────────────────
// 💾 Firestore — 폰 앱과 같은 데이터베이스
// ─────────────────────────────────────────────────────────────────────────────
export const db = getFirestore(app);

export default app;