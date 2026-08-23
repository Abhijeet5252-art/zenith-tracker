import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged, 
  User as FirebaseUser,
  UserCredential
} from 'firebase/auth';
import { auth } from './config';
import { UserProfile } from '../types';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

/**
 * Format a Firebase User object into Zenith UserProfile format
 */
export function formatFirebaseUser(user: FirebaseUser, existingProfile?: Partial<UserProfile> | null): UserProfile {
  const email = user.email || '';
  const isAdmin = email.toLowerCase() === 'akashst1001@gmail.com';

  return {
    id: user.uid,
    name: user.displayName || existingProfile?.name || 'Zenith Operator',
    email: email,
    avatar: user.photoURL || existingProfile?.avatar || undefined,
    role: isAdmin ? 'admin' : (existingProfile?.role || 'user'),
    tier: existingProfile?.tier || 'Discipline Elite',
    accountType: existingProfile?.accountType || 'engineer',
    currentStreak: existingProfile?.currentStreak || 1,
    longestStreak: existingProfile?.longestStreak || existingProfile?.currentStreak || 1,
    totalFocusMinutes: existingProfile?.totalFocusMinutes || 25,
    joinedDate: existingProfile?.joinedDate || new Date().toISOString().slice(0, 10),
    xp: existingProfile?.xp || 250,
    level: existingProfile?.level || 1,
    rank: existingProfile?.rank || 'Novice',
    streakFreezes: existingProfile?.streakFreezes ?? 1,
    streakFreezesUsed: existingProfile?.streakFreezesUsed ?? 0,
  };
}

/**
 * Sign in using Google Auth Popup
 */
export async function signInWithGoogle(): Promise<{ user: UserProfile; credential: UserCredential }> {
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    const profile = formatFirebaseUser(credential.user);
    return { user: profile, credential };
  } catch (error: any) {
    console.error('Firebase Google Sign-In error:', error);
    throw error;
  }
}

/**
 * Sign out current Firebase user
 */
export async function signOutFirebase(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Firebase Sign-Out error:', error);
    throw error;
  }
}

/**
 * Listen for Firebase Auth state changes
 */
export function subscribeToFirebaseAuthState(
  onUserChanged: (user: FirebaseUser | null) => void
): () => void {
  return onAuthStateChanged(auth, onUserChanged);
}
