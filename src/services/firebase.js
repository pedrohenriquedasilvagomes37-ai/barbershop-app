import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

// ⚠️ COLE AQUI SEU firebaseConfig
const firebaseConfig = {
  apiKey: "AIzaSyCbBPHaly3JzowU9dE8ik0UZM-axkY5CJo",
  authDomain: "barbershop-84d70.firebaseapp.com",
  projectId: "barbershop-84d70",
  storageBucket: "barbershop-84d70.firebasestorage.app",
  messagingSenderId: "1087867384923",
  appId: "1:1087867384923:web:db74f55c07811c80de7b7e",
  measurementId: "G-HZGDCHVK1C"
};

// Inicializa Firebase
const app = initializeApp(firebaseConfig)

// Exporta Firestore
export const db = getFirestore(app)

export default app