import { useState, useEffect } from 'react'
import { initializeApp } from 'firebase/app'
import {
    getAuth,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut,
    connectAuthEmulator,
    User,
} from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore/lite'

const databaseUrl = import.meta.env.VITE_FIRESTORE_URL || ''
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: 'idkyoupick.firebaseapp.com',
    projectId: 'idkyoupick',
    storageBucket: 'idkyoupick.appspot.com',
    messagingSenderId: '480932222539',
    appId: '1:480932222539:web:50a9fbddf62f33ddd45fce',
}

const app = initializeApp(firebaseConfig)
const auth = getAuth()
const emulatorAuthDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || ''
if (emulatorAuthDomain.includes('localhost') || emulatorAuthDomain.includes('192.168')) {
    connectAuthEmulator(auth, emulatorAuthDomain)
}
export const db = getFirestore(app)
if (databaseUrl.includes('localhost')) {
    connectFirestoreEmulator(
        db,
        databaseUrl.split('//')[1].split(':')[0],
        Number(databaseUrl.split(':').slice(-1).pop()),
    )
}

// auth
// undefined while firebase is still working out whether we're logged in
export const useCurrentUser = () => {
    const [curUser, setCurUser] = useState<User | null | undefined>(auth.currentUser ?? undefined)
    useEffect(() => onAuthStateChanged(auth, setCurUser), [])
    return curUser
}

export const loginUser = async (email: string, password: string) => {
    try {
        await signInWithEmailAndPassword(auth, email, password)
        return null
    } catch (error) {
        return error as { code: string; message: string }
    }
}

export const logout = async () => {
    await signOut(auth)
}
