import { db, auth } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { isVerifiedAdmin } from './firebaseSecurity';

export async function logSystemAction(
  action: string,
  category: 'Auth' | 'Roster' | 'Intake' | 'Security' | 'Session' | 'Registry' | 'System' | 'GIS Property' | 'Workforce' | 'Spiritual Care',
  details?: string,
  metadata?: Record<string, any>
) {
  try {
    // Only verified administrators may write to the protected 'logs' collection.
    // Public visitors submitting intake forms never attempt unauthorized log writes.
    if (!isVerifiedAdmin(auth.currentUser)) {
      return;
    }

    const admin = auth.currentUser?.email || 'tamispencer@apwth.org';
    const logData = {
      action: action.slice(0, 240),
      category,
      admin: admin.slice(0, 120),
      timestamp: new Date().toISOString(),
      details: (details || '').slice(0, 1000),
      metadata: metadata || {},
    };

    await addDoc(collection(db, 'logs'), logData);
  } catch (err) {
    // Non-blocking log catch to prevent interrupting main admin flows
    console.warn('Failed to write to Firestore logs collection:', err);
  }
}
