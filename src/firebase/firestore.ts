import { 
  doc, 
  setDoc, 
  getDoc, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from './config';
import { AppState, UserProfile } from '../types';

/**
 * Save user profile metadata to Firestore
 */
export async function syncUserProfileToFirestore(profile: UserProfile): Promise<void> {
  if (!profile || !profile.id) return;
  try {
    const userRef = doc(db, 'users', profile.id);
    await setDoc(userRef, {
      ...profile,
      updatedAt: new Date().toISOString(),
      serverUpdatedAt: serverTimestamp(),
    }, { merge: true });
  } catch (error) {
    console.warn('Firestore sync profile warning (using local fallback):', error);
  }
}

/**
 * Fetch user profile from Firestore
 */
export async function fetchUserProfileFromFirestore(userId: string): Promise<UserProfile | null> {
  if (!userId) return null;
  try {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    console.warn('Firestore fetch profile warning:', error);
    return null;
  }
}

/**
 * Fetch user workspace (tasks, habits, records, ratings) from Firestore
 */
export async function fetchWorkspaceFromFirestore(userId: string): Promise<Partial<AppState> | null> {
  if (!userId) return null;
  try {
    const workspaceRef = doc(db, 'workspaces', userId);
    const snap = await getDoc(workspaceRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        tasks: data.tasks || {},
        habits: data.habits || [],
        habitRecords: data.habitRecords || {},
        dailyRatings: data.dailyRatings || {},
        deskpadTasks: data.deskpadTasks || {},
        retrospectives: data.retrospectives || {},
        focusLogs: data.focusLogs || [],
        theme: data.theme,
        highContrast: data.highContrast,
        autoScheduleEnabled: data.autoScheduleEnabled,
        timezoneId: data.timezoneId,
      };
    }
    return null;
  } catch (error) {
    console.warn('Firestore fetch workspace warning:', error);
    return null;
  }
}

/**
 * Save user workspace (tasks, habits, records, ratings) to Firestore
 */
export async function saveWorkspaceToFirestore(userId: string, state: Partial<AppState>): Promise<void> {
  if (!userId) return;
  try {
    const workspaceRef = doc(db, 'workspaces', userId);
    const dataToSave = {
      userId,
      tasks: state.tasks || {},
      habits: state.habits || [],
      habitRecords: state.habitRecords || {},
      dailyRatings: state.dailyRatings || {},
      deskpadTasks: state.deskpadTasks || {},
      retrospectives: state.retrospectives || {},
      focusLogs: state.focusLogs || [],
      theme: state.theme || 'dark',
      highContrast: !!state.highContrast,
      autoScheduleEnabled: !!state.autoScheduleEnabled,
      timezoneId: state.timezoneId || Intl.DateTimeFormat().resolvedOptions().timeZone,
      updatedAt: new Date().toISOString(),
      serverUpdatedAt: serverTimestamp(),
    };
    await setDoc(workspaceRef, dataToSave, { merge: true });
  } catch (error) {
    console.warn('Firestore workspace save warning:', error);
  }
}

/**
 * Subscribe to real-time changes on user workspace in Firestore
 */
export function subscribeToUserWorkspace(
  userId: string,
  onUpdate: (data: Partial<AppState>) => void
): () => void {
  if (!userId) return () => {};
  try {
    const workspaceRef = doc(db, 'workspaces', userId);
    const unsubscribe = onSnapshot(
      workspaceRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          onUpdate({
            tasks: data.tasks || {},
            habits: data.habits || [],
            habitRecords: data.habitRecords || {},
            dailyRatings: data.dailyRatings || {},
            deskpadTasks: data.deskpadTasks || {},
            retrospectives: data.retrospectives || {},
            focusLogs: data.focusLogs || [],
            theme: data.theme,
            highContrast: data.highContrast,
            autoScheduleEnabled: data.autoScheduleEnabled,
          });
        }
      },
      (error) => {
        console.warn('Firestore workspace listener notice:', error);
      }
    );
    return unsubscribe;
  } catch (error) {
    console.warn('Could not attach Firestore listener:', error);
    return () => {};
  }
}
