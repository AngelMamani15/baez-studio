import { initializeApp, getApps, getApp } from "firebase/app"
import { getAuth, GoogleAuthProvider } from "firebase/auth"
import { getFirestore } from "firebase/firestore"
import { getStorage } from "firebase/storage"

// Configuración pública del SDK web. El acceso real lo deciden las reglas de Firestore y Storage.
export const firebaseConfig = {
  apiKey: "AIzaSyCWt_vLX68UH9WSAfdK3GBiN4EIY3MIIrc",
  authDomain: "daily-store-e814f.firebaseapp.com",
  projectId: "daily-store-e814f",
  storageBucket: "daily-store-e814f.firebasestorage.app",
  messagingSenderId: "1015952285026",
  appId: "1:1015952285026:web:5149c1895363becc59e03b",
}

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig)
export const firebaseAuth = getAuth(firebaseApp)
export const firebaseDb = getFirestore(firebaseApp)
export const firebaseStorage = getStorage(firebaseApp)
export const googleAuthProvider = new GoogleAuthProvider()
googleAuthProvider.setCustomParameters({ prompt: "select_account" })
