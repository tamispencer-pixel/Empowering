import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export async function logSystemAction(
  action: string,
  category: 'Auth' | 'Roster' | 'Intake' | 'Security' | 'Session' | 'Registry' | 'System' | 'GIS Property' | 'Workforce' | 'Spiritual Care',
  details?: string,
  metadata?: Record<string, any>
) {
  try {
    const admin = auth.currentUser?.email || 'tamispencer@apwth.org';
    const logData = {
      action,
      category,
      admin,
      timestamp: new Date().toISOString(),
      details: details || '',
      metadata: metadata || {}
    };

    await addDoc(collection(db, 'logs'), logData);
  } catch (err) {
    // Non-blocking log catch to prevent interrupting main user flows
    console.warn("Failed to write to Firestore logs collection:", err);
  }
}
