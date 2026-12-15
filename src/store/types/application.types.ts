import type { ApplicationPhase, ApplicationSource } from './enums';

export interface ApplicationCurrentStage {
  stageId: string;
  stageName: string;
  assignedAt: string;
  assignedBy: string;
}

export interface ApplicationAiValidation {
  isValid: boolean;
  score: number;
  reason: string;
  completedAt: string;
}

export interface ApplicationAiScore {
  score: number;
  recommendation: string;
  summary: string;
  strengths: string[];
  concerns: string[];
}

export interface Application {
  _id: string;
  candidateId: string;
  jobId: string;
  clientId: string;
  phase: ApplicationPhase;
  currentStage?: ApplicationCurrentStage | null;
  lastStage?: ApplicationCurrentStage | null;
  source: ApplicationSource;
  aiValidation?: ApplicationAiValidation | null;
  aiScore?: ApplicationAiScore | null;
  approvedAt?: string | null;
  approvedBy?: string | null;
  rejectedAt?: string | null;
  rejectedBy?: string | null;
  rejectionReason?: string | null;
  closedAt?: string | null;
  closedBy?: string | null;
  dispositionDate?: string | null;
  dispositionReasonId?: string | null;
  dispositionDestination?: 'candidate_pool' | 'permanently_ineligible' | null;
  internalNotes?: string | null;
  isBlocked?: boolean;
  interviewIds: string[];
  notes?: string | null;
  hiredAt?: string | null;
  hiredBy?: string | null;
  /** Hire records only: full- or part-time for this client. */
  employmentType?: EmploymentType | null;
  /** Hire records only: office hours for this client. */
  officeHours?: OfficeHours | null;
  appliedAt: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationFilters {
  jobId?: string;
  candidateId?: string;
  clientId?: string;
  phase?: ApplicationPhase;
  page?: number;
  limit?: number;
}

export type EmploymentType = 'full_time' | 'part_time';

export interface OfficeHours {
  /** 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** "HH:mm" 24-hour, in `timeZone`. */
  start: string;
  end: string;
  timeZone: string;
  note?: string | null;
}

export interface WorkScheduleInput {
  employmentType?: EmploymentType | null;
  officeHours?: OfficeHours | null;
}
