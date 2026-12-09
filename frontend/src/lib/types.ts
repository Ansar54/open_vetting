export type Role = "recruiter" | "candidate";
export type Difficulty = "junior" | "mid" | "senior";
export type AssessmentStatus = "draft" | "published" | "closed";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: Role;
}

export interface QuestionDraft {
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
  topic: string;
}

export interface RecruiterQuestion extends QuestionDraft {
  id: string;
  position: number;
}

export interface CandidateQuestion {
  id: string;
  position: number;
  prompt: string;
  options: string[];
  topic: string;
}

export interface AssessmentSummary {
  id: string;
  title: string;
  job_role: string;
  skills: string[];
  difficulty: Difficulty;
  status: AssessmentStatus;
  invite_code: string;
  time_limit_minutes: number | null;
  pass_threshold: number;
  created_at: string;
  question_count: number;
  attempt_count: number;
}

export interface AssessmentDetail extends AssessmentSummary {
  questions: RecruiterQuestion[];
}

export interface InvitePreview {
  title: string;
  job_role: string;
  skills: string[];
  difficulty: Difficulty;
  question_count: number;
  time_limit_minutes: number | null;
  company_contact: string;
}

export interface AttemptStart {
  attempt_id: string;
  assessment_title: string;
  started_at: string;
  deadline: string | null;
  questions: CandidateQuestion[];
  saved_answers: Record<string, number | null>;
}

export interface TopicScore {
  topic: string;
  correct: number;
  total: number;
}

export interface Result {
  attempt_id: string;
  assessment_id: string;
  assessment_title: string;
  candidate: User;
  started_at: string;
  submitted_at: string | null;
  score: number | null;
  correct_count: number | null;
  total: number;
  passed: boolean | null;
  topics: TopicScore[];
  feedback: string | null;
}

export interface QuestionReview {
  question_id: string;
  prompt: string;
  options: string[];
  selected_index: number | null;
  correct_index: number;
  is_correct: boolean;
  explanation: string;
  topic: string;
}

export interface ResultDetail extends Result {
  review: QuestionReview[];
}

export interface CandidateAttempt {
  attempt_id: string;
  assessment_title: string;
  job_role: string;
  invite_code: string;
  started_at: string;
  submitted_at: string | null;
  score: number | null;
  passed: boolean | null;
}
