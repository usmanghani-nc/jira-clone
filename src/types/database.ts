export type IssueType = "epic" | "story" | "task" | "bug" | "subtask";
export type IssueStatus = "todo" | "in_progress" | "done";
export type IssuePriority = "lowest" | "low" | "medium" | "high" | "highest";
export type SprintState = "planned" | "active" | "completed";

export type ProfileRow = {
  id: string;
  display_name: string;
  created_at: string;
};

export type ProjectRow = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type IssueRow = {
  id: string;
  project_id: string;
  number: number;
  summary: string;
  description: string | null;
  type: IssueType;
  status: IssueStatus;
  priority: IssuePriority;
  reporter_id: string;
  assignee_id: string | null;
  epic_id: string | null;
  sprint_id: string | null;
  story_points: number | null;
  position: number;
  created_at: string;
  updated_at: string;
};

export type SprintRow = {
  id: string;
  project_id: string;
  name: string;
  goal: string | null;
  start_date: string | null;
  end_date: string | null;
  state: SprintState;
  created_at: string;
  updated_at: string;
};

export type CommentRow = {
  id: string;
  issue_id: string;
  author_id: string;
  body: string;
  created_at: string;
  updated_at: string;
};
