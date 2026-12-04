export const LAUNCH_TASK_PROGRESS_EVENT = "ofcourses:launch-task-progress";
export const LAUNCH_TASK_UI_EVENT = "ofcourses:launch-task-ui";
export const LAUNCH_TASK_CHECK_EVENT = "ofcourses:launch-task-check";
export const LAUNCH_TASK_FEEDBACK_EVENT = "ofcourses:launch-task-feedback";

export type LaunchTaskProgressKey =
  | "military-semester"
  | "military-course"
  | "military-saved"
  | "military-layout"
  | "curriculum-map-search"
  | "curriculum-doc-search"
  | "curriculum-switch-views"
  | "degree-data-imported"
  | "degree-track-viewed"
  | "degree-guide"
  | "explore-ai"
  | "explore-reviews";

export const MILITARY_TRAINING_SEMESTER = "大一·开学前（军训）";

export function reportLaunchTaskProgress(key: LaunchTaskProgressKey) {
  window.dispatchEvent(new CustomEvent(LAUNCH_TASK_PROGRESS_EVENT, {detail: {key}}));
}

export function requestLaunchTaskUi(target: string) {
  window.dispatchEvent(new CustomEvent(LAUNCH_TASK_UI_EVENT, {detail: {target}}));
}

export function requestLaunchTaskCheck(check: string) {
  window.dispatchEvent(new CustomEvent(LAUNCH_TASK_CHECK_EVENT, {detail: {check}}));
}

export function reportLaunchTaskFeedback(message: string, success = false) {
  window.dispatchEvent(new CustomEvent(LAUNCH_TASK_FEEDBACK_EVENT, {detail: {message, success}}));
}
