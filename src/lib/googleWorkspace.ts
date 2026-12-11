import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase';

// Memory cache for Google OAuth Access Token (never stored in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Configured & Approved OAuth Scopes for Free & Functional Google Workspace APIs
export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events',
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/contacts',
  'https://www.googleapis.com/auth/contacts.readonly',
  'https://www.googleapis.com/auth/user.emails.read',
  'https://www.googleapis.com/auth/user.phonenumbers.read',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/forms.body',
  'https://www.googleapis.com/auth/forms.responses.readonly',
  'https://www.googleapis.com/auth/presentations',
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/meetings.space.created',
  'https://www.googleapis.com/auth/meetings.space.readonly',
  'https://www.googleapis.com/auth/classroom.courses',
  'https://www.googleapis.com/auth/chat.spaces',
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.messages',
  'https://www.googleapis.com/auth/chat.messages.create',
  'https://www.googleapis.com/auth/chat.messages.readonly',
  'https://www.googleapis.com/auth/chat.memberships',
];

export const initWorkspaceAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const signInWithGoogleWorkspace = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'consent select_account' });
    WORKSPACE_SCOPES.forEach(scope => provider.addScope(scope));

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to retrieve Google Workspace OAuth access token from sign-in.');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err: any) {
    console.error('Google Workspace Sign-In Error:', err);
    throw err;
  } finally {
    isSigningIn = false;
  }
};

export const getWorkspaceAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const setWorkspaceAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const logoutWorkspace = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

// ==========================================
// Workspace API Service Helpers
// ==========================================

async function workspaceFetch(url: string, options: RequestInit = {}) {
  const token = getWorkspaceAccessToken();
  if (!token) {
    throw new Error('Google Workspace OAuth token required. Please click "Sign in with Google Workspace" to connect.');
  }

  const headers = {
    ...options.headers,
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const response = await fetch(url, { ...options, headers });
  if (response.status === 401) {
    cachedAccessToken = null;
    throw new Error('Your Google Workspace access token expired. Please click "Sign in with Google Workspace" to refresh your session.');
  }
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `API error (${response.status}): ${response.statusText}`);
  }
  return response.json();
}

// 1. Google Drive API
export async function listDriveFiles(pageSize = 12, queryStr = "trashed=false") {
  let url = `https://www.googleapis.com/drive/v3/files?pageSize=${pageSize}&orderBy=modifiedTime desc&fields=files(id,name,mimeType,webViewLink,modifiedTime,iconLink)`;
  if (queryStr) {
    url += `&q=${encodeURIComponent(queryStr)}`;
  }
  return workspaceFetch(url);
}

export async function createDriveFolder(folderName: string) {
  const body = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
  };
  return workspaceFetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// 2. Google Calendar API
export async function listCalendarEvents(calendarId = 'primary') {
  const now = new Date().toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?timeMin=${encodeURIComponent(now)}&maxResults=12&orderBy=startTime&singleEvents=true`;
  return workspaceFetch(url);
}

export async function createCalendarEvent(eventData: { summary: string; description?: string; startTime: string; endTime: string }) {
  const body = {
    summary: eventData.summary,
    description: eventData.description,
    start: { dateTime: eventData.startTime },
    end: { dateTime: eventData.endTime },
  };
  return workspaceFetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// 3. Google Sheets API
export async function listDriveSheets(pageSize = 12) {
  return listDriveFiles(pageSize, "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false");
}

export async function createSpreadsheet(title: string) {
  const body = {
    properties: { title },
  };
  return workspaceFetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getSpreadsheetValues(spreadsheetId: string, range = 'A1:E10') {
  const safeId = encodeURIComponent(spreadsheetId.trim());
  return workspaceFetch(`https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${encodeURIComponent(range)}`);
}

// 4. Google Docs API
export async function listDriveDocs(pageSize = 12) {
  return listDriveFiles(pageSize, "mimeType='application/vnd.google-apps.document' and trashed=false");
}

export async function createGoogleDoc(title: string) {
  const body = { title };
  return workspaceFetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// 5. Google Tasks API
export async function listTaskLists() {
  return workspaceFetch('https://tasks.googleapis.com/tasks/v1/users/@me/lists');
}

export async function listTasks(tasklistId = '@default') {
  return workspaceFetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(tasklistId)}/tasks?showCompleted=true&maxResults=25`);
}

export async function createWorkspaceTask(title: string, notes?: string, tasklistId = '@default') {
  const body = { title, notes };
  return workspaceFetch(`https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(tasklistId)}/tasks`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function toggleWorkspaceTaskStatus(taskId: string, completed: boolean, tasklistId = '@default') {
  const body = {
    status: completed ? 'completed' : 'needsAction',
  };
  return workspaceFetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(tasklistId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    }
  );
}

// 6. Google Meet API
export async function createMeetSpace() {
  const body = { config: { accessType: 'OPEN' } };
  return workspaceFetch('https://meet.googleapis.com/v2/spaces', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// 7. Google Classroom API
export async function listClassroomCourses() {
  return workspaceFetch('https://classroom.googleapis.com/v1/courses?pageSize=12');
}

// 8. Gmail API
export async function listGmailMessages(maxResults = 10, query = '') {
  let url = `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`;
  if (query) {
    url += `&q=${encodeURIComponent(query)}`;
  }
  return workspaceFetch(url);
}

export async function getGmailMessage(messageId: string) {
  const safeId = encodeURIComponent(messageId.trim());
  return workspaceFetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${safeId}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`);
}

export async function sendGmailMessage(to: string, subject: string, bodyText: string) {
  const emailLines = [
    `To: ${to}`,
    'Content-Type: text/plain; charset=utf-8',
    'MIME-Version: 1.0',
    `Subject: ${subject}`,
    '',
    bodyText,
  ];
  const email = emailLines.join('\r\n');
  const base64EncodedEmail = btoa(unescape(encodeURIComponent(email)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return workspaceFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    body: JSON.stringify({
      raw: base64EncodedEmail,
    }),
  });
}

// 9. Google Contacts (People API)
export async function listContacts(pageSize = 25) {
  const url = `https://people.googleapis.com/v1/people/me/connections?pageSize=${pageSize}&personFields=names,emailAddresses,phoneNumbers,organizations,photos`;
  return workspaceFetch(url);
}

export async function createContact(contactData: {
  givenName: string;
  familyName?: string;
  email?: string;
  phone?: string;
  organization?: string;
}) {
  const body: any = {
    names: [
      {
        givenName: contactData.givenName,
        familyName: contactData.familyName || '',
      },
    ],
  };

  if (contactData.email) {
    body.emailAddresses = [{ value: contactData.email, type: 'work' }];
  }
  if (contactData.phone) {
    body.phoneNumbers = [{ value: contactData.phone, type: 'work' }];
  }
  if (contactData.organization) {
    body.organizations = [{ name: contactData.organization, title: 'Community Participant / Partner' }];
  }

  return workspaceFetch('https://people.googleapis.com/v1/people:createContact', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// 10. Google Chat API
export async function listChatSpaces(pageSize = 20) {
  return workspaceFetch(`https://chat.googleapis.com/v1/spaces?pageSize=${pageSize}`);
}

export async function listChatMessages(spaceName: string, pageSize = 20) {
  return workspaceFetch(`https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=${pageSize}`);
}

export async function sendChatMessage(spaceName: string, text: string) {
  return workspaceFetch(`https://chat.googleapis.com/v1/${spaceName}/messages`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export async function createChatSpace(displayName: string) {
  return workspaceFetch('https://chat.googleapis.com/v1/spaces', {
    method: 'POST',
    body: JSON.stringify({
      spaceType: 'SPACE',
      displayName,
    }),
  });
}

// 11. Google Forms API
export async function listDriveForms(pageSize = 12) {
  return listDriveFiles(pageSize, "mimeType='application/vnd.google-apps.form' and trashed=false");
}

export async function createGoogleForm(title: string, documentTitle?: string) {
  return workspaceFetch('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    body: JSON.stringify({
      info: {
        title,
        documentTitle: documentTitle || title,
      },
    }),
  });
}

export async function getGoogleForm(formId: string) {
  const safeFormId = encodeURIComponent(formId.trim());
  return workspaceFetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`);
}

export async function listFormResponses(formId: string) {
  const safeFormId = encodeURIComponent(formId.trim());
  return workspaceFetch(`https://forms.googleapis.com/v1/forms/${safeFormId}/responses?pageSize=20`);
}

// 12. Google Slides API
export async function listDriveSlides(pageSize = 12) {
  return listDriveFiles(pageSize, "mimeType='application/vnd.google-apps.presentation' and trashed=false");
}

export async function createGooglePresentation(title: string) {
  return workspaceFetch('https://slides.googleapis.com/v1/presentations', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export async function getGooglePresentation(presentationId: string) {
  const safeId = encodeURIComponent(presentationId.trim());
  return workspaceFetch(`https://slides.googleapis.com/v1/presentations/${safeId}`);
}
