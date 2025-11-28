import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// TODO: Replace with your Firebase config from Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyBfbAakx55rweKBOfdUXV2hZzTtDcw7HcY",
  authDomain: "cse-hardware-lab.firebaseapp.com",
  projectId: "cse-hardware-lab",
  storageBucket: "cse-hardware-lab.firebasestorage.app",
  messagingSenderId: "750025037237",
  appId: "1:750025037237:web:2fcc701712dc018ff1f5fc",
  measurementId: "G-1LMYBDKKHK"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);


/*if (window.location.hostname === 'localhost') {
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099'); // if you want auth emulator too
}*/

export default app;