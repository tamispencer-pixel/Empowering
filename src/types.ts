export type ProgramStatus = 'Pending' | 'Approved' | 'Denied' | 'Needs Follow-Up';

export interface Submission {
  id: string;
  name: string;
  email: string;
  phone: string;
  program: string;
  dateSubmitted: string;
  status: ProgramStatus;
  source?: string;
  notes?: string;
  preferredDate?: string;
  preferredTime?: string;
  cityState?: string;
  formResponseId?: string;
}

export interface Volunteer {
  id: string;
  name: string;
  email: string;
  phone: string;
  cityState: string;
  role: 'Volunteer' | 'Counselor' | 'Both';
  qualifications: string;
  availability: string;
  consent: boolean;
  dateSubmitted: string;
  status: ProgramStatus;
  // Disaster Ready & Emergency Relief Deployment Fields:
  disasterReadyInterest?: boolean;
  deploymentWeeks?: '1-2 weeks' | '2-4 weeks' | '4+ weeks' | 'As needed';
  emergencySkills?: string[];
  certificationsOrBadges?: string;
}

export interface SystemLog {
  id: string;
  action: string;
  category: 'Auth' | 'Roster' | 'Intake' | 'Security' | 'Session' | 'Registry' | 'System';
  admin: string;
  timestamp: string;
  details?: string;
  metadata?: Record<string, any>;
}

export interface EmergencyRegistrant {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  cityState: string;
  deploymentAvailability: '1-2 weeks' | '2-4 weeks' | '4+ weeks' | 'As needed' | 'Local Only';
  emergencySkills: string[];
  certificationsOrLicenses?: string;
  notes?: string;
  consent: boolean;
  dateSubmitted: string;
  status: 'Registered' | 'FEMA Training Queued' | 'Deployed' | 'Inactive';
}


