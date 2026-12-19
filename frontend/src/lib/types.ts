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
  created_by: string;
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

export type OrgRole = "owner" | "admin" | "member";
export type Stage = "in_progress" | "to_review" | "shortlisted" | "interviewing" | "hired" | "rejected";

export interface Me extends User {
  org_id: string | null;
  org_role: OrgRole | null;
  org_name: string | null;
}

export interface Signals {
  focus_lost_count: number;
  paste_count: number;
  total_time_ms: number;
  flagged: boolean;
}

export interface CandidateRow {
  attempt_id: string;
  candidate: User;
  assessment_id: string;
  assessment_title: string;
  stage: Stage;
  score: number | null;
  passed: boolean | null;
  started_at: string;
  submitted_at: string | null;
  signals: Signals;
  notes_count: number;
}

export interface Note {
  id: string;
  author: string;
  body: string;
  created_at: string;
}

export interface CandidateDetail extends ResultDetail {
  stage: Stage;
  signals: Signals;
  notes: Note[];
  time_spent_ms: Record<string, number>;
}

export interface Member {
  id: string;
  email: string;
  full_name: string;
  org_role: OrgRole;
  created_at: string;
}

export interface TeamInvite {
  id: string;
  email: string;
  org_role: OrgRole;
  token: string;
  created_at: string;
  expires_at: string;
}

export interface Team {
  org_id: string;
  org_name: string;
  members: Member[];
  invites: TeamInvite[];
}

export interface LibraryQuestion extends QuestionDraft {
  id: string;
  difficulty: Difficulty;
  created_at: string;
}

export interface Bucket {
  label: string;
  count: number;
}

export interface SkillScore {
  topic: string;
  pct_correct: number;
  answered: number;
}

export interface Overview {
  kpis: {
    published_tests: number;
    candidates: number;
    completed: number;
    completion_rate: number | null;
    avg_score: number | null;
    pass_rate: number | null;
  };
  score_histogram: Bucket[];
  submissions_by_day: { day: string; count: number }[];
  stage_counts: Partial<Record<Stage, number>>;
  skills: SkillScore[];
  tests: {
    assessment_id: string;
    title: string;
    started: number;
    completed: number;
    avg_score: number | null;
    pass_rate: number | null;
  }[];
}

export interface QuestionStat {
  question_id: string;
  position: number;
  prompt: string;
  topic: string;
  answered: number;
  pct_correct: number | null;
  avg_time_ms: number | null;
  option_counts: number[];
  correct_index: number;
}

export interface AssessmentAnalytics {
  started: number;
  completed: number;
  passed: number;
  avg_score: number | null;
  median_score: number | null;
  score_histogram: Bucket[];
  skills: SkillScore[];
  questions: QuestionStat[];
}
