import {useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject} from "react";
import {useAccount} from "../account/AccountContext";
import {useLocale} from "../i18n/LocaleContext";
import {useAppTheme} from "../theme/ThemeContext";
import {useOnboarding} from "./OnboardingContext";
import {useMobileMode} from "../hooks/useMobileMode";
import type {NavPage} from "../components/Navbar";
import type {TourStep} from "./types";
import desktopMedalImage from "../assets/launch-task-medal.svg";
import mobileMedalImage from "../assets/launch-task-medal-mobile.svg";
import {
  LAUNCH_TASK_FEEDBACK_EVENT,
  LAUNCH_TASK_PROGRESS_EVENT,
  LAUNCH_TASK_UI_EVENT,
  reportLaunchTaskProgress,
  requestLaunchTaskCheck,
  requestLaunchTaskUi,
  type LaunchTaskProgressKey,
} from "./launchTaskEvents";

const PROGRESS_KEY = "oc_launch_tasks_progress_v1";
const MEDAL_KEY = "oc_launch_tasks_medal_v1";

type LocaleText = {zh: string; en: string};
type TaskItem = {
  key: LaunchTaskProgressKey;
  title: LocaleText;
  description: LocaleText;
  optional?: boolean;
  guide: TourStep;
  checkSemester?: boolean;
};
type Mission = {
  id: string;
  title: LocaleText;
  subtitle: LocaleText;
  description: LocaleText;
  optionalGroup?: boolean;
  items: TaskItem[];
};

const step = (id: string, targetPage: TourStep["targetPage"], selector: string, title: LocaleText, body: LocaleText, beforeShow?: () => void): TourStep => ({
  id,
  targetPage,
  selector,
  title,
  body,
  beforeShow,
});

const missions: Mission[] = [
  {
    id: "military",
    title: {zh: "记录大一·军训学期课程", en: "Record first-year military-training courses"},
    subtitle: {zh: "工作台 · 课程记录", en: "Workspace · course record"},
    description: {
      zh: "从工作台的预选课程栏开始：先确认目标学期，再把课程加入预选，最后保存为历史记录。保存后，这个学期会出现在工作台的历史记录中。",
      en: "Start in Workspace. Confirm the target semester, add courses to the preselection, and save them as a history record. The semester will then appear in Workspace history.",
    },
    items: [
      {
        key: "military-semester",
        title: {zh: "确认预选课程栏学期为 大一·军训", en: "Set the preselection semester to First-year military training"},
        description: {zh: "前往工作台，在预选课程栏查看当前学期。若不是“大一·开学前（军训）”，请先切换，再点击检查。", en: "Open Workspace and check the semester in Preselection. If it is not First-year · Before classes (Military training), change it, then check."},
        checkSemester: true,
        guide: step("launch-military-semester", "workspace", "[data-quest='semester']", {zh: "确认预选学期", en: "Check the preselection semester"}, {zh: "在这里选择“大一·开学前（军训）”。选择后点击任务面板中的检查按钮，系统会核对当前选项。", en: "Choose First-year · Before classes (Military training) here. Then use the task panel's Check button to confirm the selection."}, () => requestLaunchTaskUi("workspace-preselection")),
      },
      {
        key: "military-course",
        title: {zh: "在课程目录中加入军训学期课程", en: "Add a course from the military-training semester"},
        description: {zh: "根据自己的实际安排选择课程。点击课程行左侧的“+”后，课程会先出现在预选课程栏；这时还没有保存到历史记录。", en: "Choose a course that matches your actual schedule. Click the plus beside a course to add it to Preselection. It is not in history until you save it."},
        guide: step("launch-military-course", "workspace", "[data-quest='catalog']", {zh: "从课程目录添加课程", en: "Add a course from the catalog"}, {zh: "在课程目录中找到符合自己实际安排的课程，点击课程行左侧的“+”。添加后，课程会出现在预选课程栏。", en: "Find a course that matches your actual schedule and click the plus beside it. The course will appear in Preselection."}),
      },
      {
        key: "military-saved",
        title: {zh: "在预选课程栏保存课程记录", en: "Save the course record from Preselection"},
        description: {zh: "确认预选课程后，点击保存。保存成功后，工作台历史记录会新增大一·军训学期。", en: "Review the selected courses and click Save. A first-year military-training entry will then appear in Workspace history."},
        guide: step("launch-military-save", "workspace", "[data-quest='save-record']", {zh: "保存本学期记录", en: "Save this semester's record"}, {zh: "确认课程无误后，点击预选课程栏中的保存按钮。保存成功即完成这组核心任务。", en: "After reviewing the courses, click Save in Preselection. A successful save completes this core mission."}, () => requestLaunchTaskUi("workspace-preselection")),
      },
      {
        key: "military-layout",
        title: {zh: "了解工作台布局", en: "Explore the Workspace layout"},
        description: {zh: "查看历史记录、预选课程和课程目录如何配合完成选课规划。", en: "Learn how history, preselection, and the course catalog work together."},
        optional: true,
        guide: step("launch-workspace-layout", "workspace", "[data-tour='workspace']", {zh: "认识工作台", en: "Explore Workspace"}, {zh: "工作台由历史记录、预选课程和课程目录组成。历史记录保存已确认的学期课程；预选课程用于当前编辑；课程目录用于搜索和添加课程。", en: "Workspace has History, Preselection, and the Course Catalog. History stores saved semester records, Preselection holds the current draft, and the catalog is where you search and add courses."}),
      },
    ],
  },
  {
    id: "curriculum",
    title: {zh: "查找培养要求与课程", en: "Find curriculum requirements and courses"},
    subtitle: {zh: "培养方案 · 导图与文档", en: "Curriculum · maps and documents"},
    description: {
      zh: "培养方案页有导图和书院文件。导图适合按模块、课组查找课程；文档搜索适合定位培养要求、课程安排和关键词。",
      en: "The Curriculum page contains interactive maps and college documents. Use maps to browse modules and groups, and document search to locate requirements, course schedules, and terms.",
    },
    items: [
      {
        key: "curriculum-map-search",
        title: {zh: "在任一导图中进行搜索", en: "Search in any curriculum map"},
        description: {zh: "进入培养方案页的导图，搜索课程名或模块名，并选择一个结果查看它在方案中的位置。", en: "Open a map on the Curriculum page, search for a course or module, and select a result to see its place in the plan."},
        guide: step("launch-curriculum-map-search", "curriculum", "[data-quest='map-search']", {zh: "在导图中查找课程", en: "Search the curriculum map"}, {zh: "列表图的搜索框位于导图上方；树状图可点击放大镜打开搜索；关系图可在课程视角中搜索。输入名称后选择匹配结果。", en: "The list map has a search field above it; the tree map opens search from its magnifier; the relation map searches in Course view. Enter a name and choose a matching result."}, () => requestLaunchTaskUi("curriculum-map")),
      },
      {
        key: "curriculum-doc-search",
        title: {zh: "在培养方案文档中进行搜索", en: "Search a curriculum document"},
        description: {zh: "切换到方案资料，选择需要查看的文件，再输入课程名、课组或关键词。出现匹配结果后即可完成。", en: "Switch to documents, choose a file, and search for a course, group, or keyword. A matching result completes this task."},
        guide: step("launch-curriculum-doc-search", "curriculum", "[data-quest='doc-search']", {zh: "搜索培养方案文档", en: "Search curriculum documents"}, {zh: "切换到“方案”资料后，在文档顶部搜索课程名、课组或关键词。下方会标出匹配位置。", en: "Switch to the Docs view and search for a course, group, or term at the top. Matching locations will be highlighted below."}, () => requestLaunchTaskUi("curriculum-doc")),
      },
      {
        key: "curriculum-switch-views",
        title: {zh: "切换导图视图", en: "Switch map views"},
        description: {zh: "试试列表图、树状图和关系图，选择更适合当前查找目标的视图。", en: "Try List, Tree, and Relation views to find the one that best fits your current question."},
        optional: true,
        guide: step("launch-curriculum-map-views", "curriculum", "[data-tour='curriculum-map-views']", {zh: "切换导图视图", en: "Switch map views"}, {zh: "列表图按模块和课组逐层展开，树状图展示方案结构，关系图展示课程与课组之间的关系。", en: "List expands modules and groups, Tree shows the plan structure, and Relation shows links between courses and groups."}, () => requestLaunchTaskUi("curriculum-map")),
      },
    ],
  },
  {
    id: "degree",
    title: {zh: "查看学位评定进度", en: "Review degree progress"},
    subtitle: {zh: "综合工具 · 学位评定", en: "Tools · Degree Evaluation"},
    description: {
      zh: "学位评定会读取一份课程记录，并按培养方案计算不同学位轨道的进度。这里展示的是规划参考；正式要求请以对应年级的书院文件为准。",
      en: "Degree Evaluation reads a course record and calculates progress across degree tracks. Treat it as a planning reference; check the college documents for the rules that apply to your cohort.",
    },
    items: [
      {
        key: "degree-data-imported",
        title: {zh: "选择课程数据来源", en: "Choose a course-data source"},
        description: {zh: "可以导入本浏览器的工作台记录、云端方案或本地 JSON 文件。选择后，系统会据此计算学位进度。", en: "Use Workspace data in this browser, a cloud plan, or a local JSON file. The selected data is used to calculate degree progress."},
        guide: step("launch-degree-source", "tools", "[data-quest='degree-source']", {zh: "选择课程数据来源", en: "Choose a course-data source"}, {zh: "在学位评定页选择数据来源：本地 JSON、云端方案，或直接读取当前浏览器的工作台数据。", en: "On Degree Evaluation, choose Local JSON, a cloud plan, or the Workspace data in this browser."}, () => requestLaunchTaskUi("tools-degree")),
      },
      {
        key: "degree-track-viewed",
        title: {zh: "查看任一学位轨道进度", en: "Review a degree-track progress card"},
        description: {zh: "导入成功后查看下方的学位获取进度卡片，了解已计入的学分和还需完成的要求。", en: "After importing data, review a degree progress card below to see earned credits and remaining requirements."},
        guide: step("launch-degree-results", "tools", "[data-quest='degree-results']", {zh: "查看学位进度结果", en: "Review degree progress"}, {zh: "导入课程数据后，学位评定结果会显示在这里。可展开轨道卡片查看学分、课组和差距。", en: "After course data is imported, degree results appear here. Expand a track card to review credits, groups, and remaining requirements."}, () => requestLaunchTaskUi("tools-degree")),
      },
      {
        key: "degree-guide",
        title: {zh: "阅读学位评定规则", en: "Read the degree-evaluation rules"},
        description: {zh: "了解学位评定结果如何计算，以及不同轨道适用的培养方案版本。", en: "Learn how results are calculated and which curriculum version applies to each track."},
        optional: true,
        guide: step("launch-degree-wiki", "guide", "[data-quest='guide-content']", {zh: "阅读学位评定说明", en: "Read the degree guide"}, {zh: "使用指南中的学位评定主题解释数据来源、进度含义和各轨道规则。", en: "The Degree Evaluation guide explains data sources, progress indicators, and track requirements."}, () => requestLaunchTaskUi("guide-degree")),
      },
    ],
  },
  {
    id: "explore-ai",
    title: {zh: "了解 AI 助手", en: "Explore the AI assistant"},
    subtitle: {zh: "自由探索 · 不要求发送问题", en: "Explore · no question required"},
    description: {zh: "浏览 AI 助手的功能、数据来源和使用额度说明。是否发送问题由你决定；发送问题会消耗每日额度。", en: "Explore the assistant's features, data sources, and usage notices. Sending a question is optional and uses daily quota."},
    optionalGroup: true,
    items: [{
      key: "explore-ai",
      title: {zh: "打开 AI 推荐助手页面", en: "Open the AI Assistant page"},
      description: {zh: "了解数据来源与提问区域。此任务不会自动发送问题，也不会消耗 API 额度。", en: "Review the data-source panel and composer. This task will not send a question or use API quota."},
      optional: true,
      guide: step("launch-ai-explore", "tools", "[data-tour='ai-assistant-composer']", {zh: "了解 AI 推荐助手", en: "Explore the AI Assistant"}, {zh: "查看页面中的数据来源与提问区域。提问会使用每日额度，请在确认问题有效后再发送。", en: "Review the data-source controls and question composer. Sending a question uses daily quota, so submit only when ready."}, () => requestLaunchTaskUi("tools-ai")),
    }],
  },
  {
    id: "explore-reviews",
    title: {zh: "了解课程评价", en: "Explore Course Reviews"},
    subtitle: {zh: "自由探索 · 发布评价为选做", en: "Explore · posting is optional"},
    description: {zh: "浏览课程评价的搜索入口、热度榜和评价内容。发布评价前请阅读页面规则；是否发布由你决定。", en: "Explore course search, the hot list, and review posts. Read the rules before posting; publishing is optional."},
    optionalGroup: true,
    items: [{
      key: "explore-reviews",
      title: {zh: "打开课程评价页面", en: "Open the Course Reviews page"},
      description: {zh: "查看搜索、热门评价和规则说明，不需要发布内容即可完成。", en: "Review search, popular posts, and the rules. You do not need to publish anything."},
      optional: true,
      guide: step("launch-reviews-explore", "tools", "[data-tour='review-search']", {zh: "了解课程评价", en: "Explore Course Reviews"}, {zh: "在这里搜索课程和浏览评价。发布评价需要登录，发布前请阅读规则说明。", en: "Search for courses and browse reviews here. Posting requires signing in; read the rules first."}, () => requestLaunchTaskUi("tools-review")),
    }],
  },
];

function progressStorageKey(prefix: string | null | undefined, mode: "pc" | "mobile") {
  return prefix ? `${PROGRESS_KEY}:${encodeURIComponent(prefix.trim().toLowerCase())}:${mode}` : null;
}

function medalStorageKey(prefix: string | null | undefined, mode: "pc" | "mobile") {
  return prefix ? `${MEDAL_KEY}:${encodeURIComponent(prefix.trim().toLowerCase())}:${mode}` : null;
}

function launcherStorageKey(prefix: string | null | undefined, mode: "pc" | "mobile", kind: "hidden" | "position") {
  const account = prefix ? encodeURIComponent(prefix.trim().toLowerCase()) : "guest";
  return `oc_launch_tasks_${kind}_v1:${account}:${mode}`;
}

function readProgress(key: string | null): Partial<Record<LaunchTaskProgressKey, boolean>> {
  if (!key) return {};
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch { return {}; }
}

function defaultLauncherPosition(mode: "pc" | "mobile", page: NavPage): {x: number; y: number} {
  if (typeof window === "undefined") return {x: 20, y: 20};
  if (mode === "mobile") {
    const x = Math.max(8, window.innerWidth - 62);
    // The curriculum map occupies the upper-right search area; park the orb below its list instead.
    if (page === "curriculum") return {x, y: Math.max(8, window.innerHeight - 156)};
    return {x, y: 122};
  }
  return {x: 24, y: Math.max(8, window.innerHeight - 108)};
}

function clampLauncherPosition(point: {x: number; y: number}, node: HTMLElement | null) {
  const width = (node?.offsetWidth ?? 44) + 14;
  const height = node?.offsetHeight ?? 44;
  return {
    x: Math.max(8, Math.min(point.x, window.innerWidth - width - 8)),
    y: Math.max(8, Math.min(point.y, window.innerHeight - height - 8)),
  };
}

function MedalMark({small = false, mobile = false}: {small?: boolean; mobile?: boolean}) {
  return <img src={mobile ? mobileMedalImage : desktopMedalImage} alt="" aria-hidden="true" className={small ? "h-9 w-8 object-contain" : "h-14 w-12 object-contain"} />;
}

export function LaunchTasksPanel({currentPage}: {currentPage: NavPage}) {
  const {locale} = useLocale();
  const {theme} = useAppTheme();
  const {user, openAuthModal} = useAccount();
  const {startTour, navigateTo} = useOnboarding();
  const {mobileMode, forcedMode} = useMobileMode();
  const displayMode: "pc" | "mobile" = (forcedMode ?? mobileMode) === "mobile" ? "mobile" : "pc";
  const isMobile = displayMode === "mobile";
  const zh = locale === "zh";
  const dark = theme === "dark";
  const accountProgressKey = progressStorageKey(user?.prefix, displayMode);
  const accountMedalKey = medalStorageKey(user?.prefix, displayMode);
  const launcherHiddenKey = launcherStorageKey(user?.prefix, displayMode, "hidden");
  const launcherPositionKey = launcherStorageKey(user?.prefix, displayMode, "position");
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState("military");
  const [progressState, setProgressState] = useState<{key: string | null; value: Partial<Record<LaunchTaskProgressKey, boolean>>}>({key: null, value: {}});
  const [claimedState, setClaimedState] = useState<{key: string | null; value: boolean}>({key: null, value: false});
  const [launcherHiddenState, setLauncherHiddenState] = useState<{key: string | null; value: boolean}>({key: null, value: false});
  const [launcherPositionState, setLauncherPositionState] = useState<{key: string | null; value: {x: number; y: number} | null}>({key: null, value: null});
  const [showRewardCelebration, setShowRewardCelebration] = useState(false);
  const progress = accountProgressKey && progressState.key === accountProgressKey ? progressState.value : {};
  const claimed = Boolean(accountMedalKey && claimedState.key === accountMedalKey && claimedState.value);
  const launcherHidden = launcherHiddenState.key === launcherHiddenKey && launcherHiddenState.value;
  const launcherPosition = launcherPositionState.key === launcherPositionKey && launcherPositionState.value
    ? launcherPositionState.value
    : defaultLauncherPosition(displayMode, currentPage);
  const [feedback, setFeedback] = useState("");
  const [launchingAuth, setLaunchingAuth] = useState(false);
  const detailScrollRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLDivElement>(null);
  const launcherDragRef = useRef<{pointerId: number; clientX: number; clientY: number; originX: number; originY: number; moved: boolean} | null>(null);
  const suppressLauncherClickRef = useRef(false);
  const currentMission = missions.find((mission) => mission.id === selectedId) ?? missions[0];
  const coreMissions = missions.filter((mission) => !mission.optionalGroup);
  const coreComplete = coreMissions.filter((mission) => mission.items.filter((item) => !item.optional).every((item) => progress[item.key])).length;
  const coreTotal = coreMissions.length;
  const canClaim = coreComplete === coreTotal;

  const progressForMission = (mission: Mission) => {
    const countedItems = mission.optionalGroup ? mission.items : mission.items.filter((item) => !item.optional);
    return {done: countedItems.filter((item) => progress[item.key]).length, total: countedItems.length};
  };

  useEffect(() => {
    const onProgress = (event: Event) => {
      const key = (event as CustomEvent<{key?: LaunchTaskProgressKey}>).detail?.key;
      if (!key || !accountProgressKey) return;
      setProgressState((current) => {
        const previous = current.key === accountProgressKey ? current.value : readProgress(accountProgressKey);
        return {key: accountProgressKey, value: {...previous, [key]: true}};
      });
      setFeedback("");
    };
    const onFeedback = (event: Event) => {
      const detail = (event as CustomEvent<{message?: string; success?: boolean}>).detail;
      if (detail?.success && accountProgressKey) {
        setProgressState((current) => {
          const previous = current.key === accountProgressKey ? current.value : readProgress(accountProgressKey);
          return {key: accountProgressKey, value: {...previous, "military-semester": true}};
        });
      }
      setFeedback(detail?.message ?? "");
    };
    const onOpen = (event: Event) => {
      const target = (event as CustomEvent<{target?: string}>).detail?.target;
      if (target === "open") { setOpen(true); setFeedback(""); }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === accountProgressKey && accountProgressKey) {
        setProgressState({key: accountProgressKey, value: readProgress(accountProgressKey)});
      } else if (event.key === accountMedalKey && accountMedalKey) {
        setClaimedState({key: accountMedalKey, value: event.newValue === "claimed"});
      } else if (event.key === launcherHiddenKey) {
        setLauncherHiddenState({key: launcherHiddenKey, value: event.newValue === "hidden"});
      } else if (event.key === launcherPositionKey && launcherPositionKey) {
        try {
          const parsed = JSON.parse(event.newValue ?? "null");
          if (parsed && Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
            setLauncherPositionState({key: launcherPositionKey, value: clampLauncherPosition(parsed, launcherRef.current)});
          }
        } catch { /* ignore invalid saved positions */ }
      }
    };
    window.addEventListener(LAUNCH_TASK_PROGRESS_EVENT, onProgress);
    window.addEventListener(LAUNCH_TASK_FEEDBACK_EVENT, onFeedback);
    window.addEventListener(LAUNCH_TASK_UI_EVENT, onOpen);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(LAUNCH_TASK_PROGRESS_EVENT, onProgress);
      window.removeEventListener(LAUNCH_TASK_FEEDBACK_EVENT, onFeedback);
      window.removeEventListener(LAUNCH_TASK_UI_EVENT, onOpen);
      window.removeEventListener("storage", onStorage);
    };
  }, [accountProgressKey, accountMedalKey, launcherHiddenKey, launcherPositionKey]);

  useEffect(() => {
    if (!accountProgressKey || !accountMedalKey) {
      setProgressState({key: null, value: {}});
      setClaimedState({key: null, value: false});
      return;
    }
    setProgressState({key: accountProgressKey, value: readProgress(accountProgressKey)});
    setClaimedState({key: accountMedalKey, value: localStorage.getItem(accountMedalKey) === "claimed"});
  }, [accountProgressKey, accountMedalKey]);

  useEffect(() => {
    let hidden = false;
    let point: {x: number; y: number} | null = null;
    try {
      hidden = localStorage.getItem(launcherHiddenKey) === "hidden";
      const saved = JSON.parse(localStorage.getItem(launcherPositionKey) ?? "null");
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) point = clampLauncherPosition(saved, launcherRef.current);
    } catch { /* storage may be unavailable */ }
    setLauncherHiddenState({key: launcherHiddenKey, value: hidden});
    setLauncherPositionState({key: launcherPositionKey, value: point ?? defaultLauncherPosition(displayMode, currentPage)});
  }, [launcherHiddenKey, launcherPositionKey, displayMode, currentPage]);

  useEffect(() => {
    const handleResize = () => {
      setLauncherPositionState((current) => current.key === launcherPositionKey && current.value
        ? {...current, value: clampLauncherPosition(current.value, launcherRef.current)}
        : current);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [launcherPositionKey]);

  useEffect(() => {
    if (!accountProgressKey || progressState.key !== accountProgressKey) return;
    try { localStorage.setItem(accountProgressKey, JSON.stringify(progressState.value)); } catch { /* storage may be unavailable */ }
  }, [accountProgressKey, progressState]);

  const startGuide = (item: TaskItem) => {
    setOpen(false);
    setFeedback("");
    if (item.key === "degree-guide") {
      reportLaunchTaskProgress("degree-guide");
      navigateTo("guide", "degree");
      return;
    }
    startTour([item.guide]);
  };

  const checkSemester = () => {
    setFeedback("");
    requestLaunchTaskCheck("military-semester");
  };

  const claimMedal = () => {
    if (!accountMedalKey || !canClaim || claimed) return;
    setClaimedState({key: accountMedalKey, value: true});
    setShowRewardCelebration(true);
    try { localStorage.setItem(accountMedalKey, "claimed"); } catch { /* storage may be unavailable */ }
  };

  const dismissLauncher = () => {
    try { localStorage.setItem(launcherHiddenKey, "hidden"); } catch { /* storage may be unavailable */ }
    setLauncherHiddenState({key: launcherHiddenKey, value: true});
  };

  const beginLauncherDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    launcherDragRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      originX: launcherPosition.x,
      originY: launcherPosition.y,
      moved: false,
    };
    suppressLauncherClickRef.current = false;
  };

  const moveLauncher = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = launcherDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.clientX;
    const dy = event.clientY - drag.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
    if (!drag.moved) return;
    const point = clampLauncherPosition({x: drag.originX + dx, y: drag.originY + dy}, launcherRef.current);
    setLauncherPositionState({key: launcherPositionKey, value: point});
  };

  const endLauncherDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = launcherDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.moved) {
      const point = clampLauncherPosition({x: drag.originX + event.clientX - drag.clientX, y: drag.originY + event.clientY - drag.clientY}, launcherRef.current);
      setLauncherPositionState({key: launcherPositionKey, value: point});
      try { localStorage.setItem(launcherPositionKey, JSON.stringify(point)); } catch { /* storage may be unavailable */ }
      suppressLauncherClickRef.current = true;
      window.setTimeout(() => { suppressLauncherClickRef.current = false; }, 120);
    }
    launcherDragRef.current = null;
  };

  const missionList = useMemo(() => ({
    main: missions.filter((mission) => !mission.optionalGroup),
    explore: missions.filter((mission) => mission.optionalGroup),
  }), []);

  return (
    <>
      {!launcherHidden && currentPage !== "guide" && (
        <div
          ref={launcherRef}
          data-tour="launch-tasks-launcher"
          data-current-page={currentPage}
          className="fixed z-[60]"
          style={{left: launcherPosition.x, top: launcherPosition.y}}
        >
          <button
            type="button"
            onPointerDown={beginLauncherDrag}
            onPointerMove={moveLauncher}
            onPointerUp={endLauncherDrag}
            onPointerCancel={endLauncherDrag}
            onClick={(event) => {
              if (suppressLauncherClickRef.current) { event.preventDefault(); suppressLauncherClickRef.current = false; return; }
              setOpen(true);
              setFeedback("");
            }}
            aria-label={zh ? (user ? "打开启航任务" : "登录后开启启航任务") : (user ? "Open Launch Tasks" : "Sign in to start Launch Tasks")}
            title={zh ? (user ? "启航任务 · 按住可拖动" : "登录后开启启航任务 · 按住可拖动") : (user ? "Launch Tasks · drag to move" : "Sign in to start · drag to move")}
            className={`flex touch-none select-none items-center justify-center border shadow-lg transition-colors ${isMobile ? "h-10 w-10 rounded-full" : "min-h-11 gap-2 rounded-full px-3 py-1.5 text-left"} ${dark ? "border-amber-200/30 bg-[#17212c]/95 text-amber-100 shadow-black/30 hover:bg-[#202d3b]" : "border-amber-500/30 bg-white/95 text-slate-800 shadow-slate-900/15 hover:bg-amber-50"} cursor-grab active:cursor-grabbing`}
          >
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${dark ? "bg-amber-100/10 text-amber-200" : "bg-amber-50 text-amber-700"}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
                <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
              </svg>
            </span>
            {!isMobile && <span className="text-xs font-semibold">{zh ? "启航任务" : "Launch Tasks"}</span>}
            {!isMobile && !user && <span className={`text-[10px] ${dark ? "text-white/45" : "text-slate-500"}`}>{zh ? "登录后开启" : "Sign in"}</span>}
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-[#070c12]/75 p-0 backdrop-blur-sm sm:p-5" role="dialog" aria-modal="true" aria-label={zh ? "启航任务" : "Launch Tasks"} onClick={() => setOpen(false)}>
          <section
            onClick={(event) => event.stopPropagation()}
            className={`relative flex h-[100dvh] w-full flex-col overflow-hidden border sm:h-[min(850px,90vh)] sm:max-w-6xl sm:rounded-2xl ${dark ? "border-white/10 bg-[#0f1822] text-slate-100" : "border-slate-200 bg-slate-50 text-slate-900"}`}
          >
            <button type="button" onClick={() => setOpen(false)} aria-label={zh ? "关闭启航任务" : "Close Launch Tasks"} className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full text-xl transition-colors ${dark ? "text-white/60 hover:bg-white/10 hover:text-white" : "text-slate-500 hover:bg-slate-200 hover:text-slate-900"}`}>×</button>

            {!user ? (
              <div className="m-auto flex w-full max-w-md flex-col items-center px-7 py-12 text-center">
                <div className={`mb-5 flex h-16 w-16 items-center justify-center rounded-2xl ${dark ? "bg-amber-200/10" : "bg-amber-50"}`}><MedalMark mobile={isMobile} /></div>
                <h1 className="text-2xl font-bold">{zh ? "登录后开启启航任务" : "Sign in to start Launch Tasks"}</h1>
                <p className={`mt-3 text-sm leading-7 ${dark ? "text-slate-300/70" : "text-slate-600"}`}>
                  {zh ? "启航任务会记录你在本站完成的学习规划步骤，因此需要登录账号后使用。登录后，任务进度会保存在当前账号对应的浏览器中。" : "Launch Tasks tracks the planning steps you complete on this site, so you need to sign in first. Progress is saved in this browser for your account."}
                </p>
                <button
                  type="button"
                  disabled={launchingAuth}
                  onClick={() => { setLaunchingAuth(true); setOpen(false); window.setTimeout(() => { openAuthModal(); setLaunchingAuth(false); }, 100); }}
                  className="mt-7 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-900/20 transition hover:bg-blue-500"
                >{zh ? "登录 / 注册" : "Sign in / Register"}</button>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                  <button type="button" onClick={() => setOpen(false)} className={`px-3 py-2 text-sm ${dark ? "text-slate-300/60 hover:text-white" : "text-slate-500 hover:text-slate-900"}`}>{zh ? "稍后再说" : "Maybe later"}</button>
                  <button type="button" onClick={() => { dismissLauncher(); setOpen(false); }} title={zh ? "仍可从导航栏的教程入口重新打开" : "You can reopen it from the tutorial hub in the navigation"} className={`px-3 py-2 text-xs ${dark ? "text-slate-300/45 hover:text-slate-200" : "text-slate-400 hover:text-slate-700"}`}>{zh ? "长期隐藏悬浮入口" : "Hide floating launcher"}</button>
                </div>
              </div>
            ) : (
              <>
                <header className={`shrink-0 px-5 pb-3 pt-5 sm:px-7 sm:pb-5 sm:pt-6 ${dark ? "bg-gradient-to-r from-[#101c29] to-[#111922]" : "bg-gradient-to-r from-slate-100 to-white"}`}>
                  <div className="flex items-center justify-between gap-3 pr-9">
                    <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${dark ? "border-amber-200/30 bg-amber-100/10" : "border-amber-500/30 bg-amber-50"}`}>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={dark ? "text-amber-200" : "text-amber-700"} aria-hidden="true"><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg>
                    </span>
                    <div className="min-w-0">
                      <h1 className="text-xl font-bold tracking-wide sm:text-2xl">{zh ? "启航任务" : "Launch Tasks"}</h1>
                      <p className={`mt-0.5 text-xs sm:text-sm ${dark ? "text-slate-300/70" : "text-slate-600"}`}>{zh ? "从一次记录开始，熟悉 OfCourses" : "Get started with OfCourses, one record at a time"}</p>
                    </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => { dismissLauncher(); setOpen(false); }}
                      title={zh ? "仍可从导航栏的教程入口重新打开" : "You can reopen it from the tutorial hub in the navigation"}
                      className={`shrink-0 rounded-lg px-1.5 py-2 text-[10px] transition-colors sm:px-2 sm:text-xs ${dark ? "text-slate-300/45 hover:bg-white/5 hover:text-slate-200" : "text-slate-500 hover:bg-black/5 hover:text-slate-700"}`}
                    >{zh ? <><span className="sm:hidden">长期隐藏</span><span className="hidden sm:inline">长期隐藏悬浮入口</span></> : "Hide launcher"}</button>
                  </div>

                  <div className={`mt-4 border-b pb-3 sm:mt-5 sm:pb-4 ${dark ? "border-white/10" : "border-slate-200"}`}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <span className="text-sm font-medium sm:text-base">{zh ? "核心任务进度" : "Core mission progress"}</span>
                          <span className={`hidden text-xs sm:inline ${dark ? "text-slate-300/55" : "text-slate-500"}`}>{zh ? "完成三个核心任务后，可在进度条末端领取「规划启程」奖章。" : "Complete all three core missions to claim the Planning Launch medal at the end of the bar."}</span>
                        </div>
                        <span className={`mt-1 block text-[11px] sm:hidden ${dark ? "text-slate-300/55" : "text-slate-500"}`}>{zh ? "完成 3 项后可领取「规划启程」奖章" : "Complete all 3 to claim the Planning Launch medal"}</span>
                      </div>
                      <strong className={`shrink-0 text-lg tracking-wider ${dark ? "text-amber-200" : "text-amber-700"}`}>{coreComplete}<span className="opacity-55"> / {coreTotal}</span></strong>
                    </div>
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className={`h-2 flex-1 overflow-hidden rounded-full ${dark ? "bg-white/10" : "bg-slate-200"}`} role="progressbar" aria-label={zh ? "核心任务进度" : "Core mission progress"} aria-valuenow={coreComplete} aria-valuemin={0} aria-valuemax={coreTotal}>
                        <div className="h-full rounded-full bg-gradient-to-r from-amber-200 via-amber-400 to-amber-500 transition-[width] duration-500" style={{width: `${(coreComplete / coreTotal) * 100}%`}} />
                      </div>
                      <button type="button" onClick={claimMedal} disabled={!canClaim || claimed} title={canClaim ? (claimed ? (zh ? "已领取规划启程奖章" : "Planning Launch medal claimed") : (zh ? "领取规划启程奖章" : "Claim Planning Launch medal")) : (zh ? "完成三个核心任务后解锁" : "Complete all core missions to unlock")} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition ${canClaim && !claimed ? (dark ? "border-amber-200/60 bg-amber-200/10 hover:bg-amber-200/20" : "border-amber-500/50 bg-amber-50 hover:bg-amber-100") : (dark ? "border-white/10 bg-white/[0.03] opacity-45" : "border-slate-200 bg-white opacity-50")} ${claimed ? "ring-1 ring-emerald-400/50" : ""}`}>
                        <MedalMark small mobile={isMobile} />
                      </button>
                    </div>
                    <div className={`mt-1 text-right text-[10px] ${dark ? "text-slate-300/45" : "text-slate-400"}`}>{claimed ? (zh ? "已领取" : "Claimed") : canClaim ? (zh ? "点击领取" : "Tap to claim") : (zh ? `${coreComplete}/${coreTotal} 解锁` : `${coreComplete}/${coreTotal} to unlock`)}</div>
                  </div>
                </header>

                <div className="grid min-h-0 min-w-0 w-full flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] sm:grid-rows-1 sm:grid-cols-[minmax(275px,34%)_1fr]">
                  <aside className={`flex min-h-0 min-w-0 w-full flex-col px-5 pb-2 pt-2 sm:border-r sm:px-5 sm:pb-4 sm:pt-5 ${dark ? "border-white/10" : "border-slate-200"}`}>
                    <div className="sm:hidden">
                      <MissionNav title={zh ? "任务目录" : "Missions"} items={missions} selectedId={selectedId} progress={progress} onSelect={(id) => { setSelectedId(id); setFeedback(""); }} dark={dark} locale={locale} mobile />
                    </div>
                    <div className="hidden min-h-0 flex-1 flex-col gap-5 sm:flex">
                      <MissionNav title={zh ? "核心任务" : "Core missions"} items={missionList.main} selectedId={selectedId} progress={progress} onSelect={(id) => { setSelectedId(id); setFeedback(""); }} dark={dark} locale={locale} />
                      <MissionNav title={zh ? "自由探索" : "Explore"} items={missionList.explore} selectedId={selectedId} progress={progress} onSelect={(id) => { setSelectedId(id); setFeedback(""); }} dark={dark} locale={locale} />
                    </div>
                  </aside>

                  <div className="relative h-full min-h-0 min-w-0 overflow-hidden">
                  <article
                    id="launch-task-detail-scroll"
                    key={currentMission.id}
                    ref={detailScrollRef}
                    className={`absolute inset-0 min-h-0 overflow-y-auto pl-5 pr-8 pb-8 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:pl-8 sm:pr-10 sm:pb-7 sm:pt-7 ${dark ? "text-slate-100" : "text-slate-900"}`}
                  >
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${currentMission.optionalGroup ? (dark ? "bg-violet-300/10 text-violet-200" : "bg-violet-100 text-violet-700") : (dark ? "bg-amber-200/10 text-amber-200" : "bg-amber-100 text-amber-800")}`}>{currentMission.optionalGroup ? (zh ? "自由探索" : "Explore") : (zh ? "核心任务" : "Core")}</span>
                        <span className={`truncate text-[11px] ${dark ? "text-slate-300/50" : "text-slate-500"}`}>{currentMission.subtitle[locale]}</span>
                      </div>
                      {!currentMission.optionalGroup && <span className={`shrink-0 text-xs ${dark ? "text-slate-300/60" : "text-slate-500"}`}>{progressForMission(currentMission).done}/{progressForMission(currentMission).total}</span>}
                    </div>
                    <h2 className="text-xl font-bold leading-snug sm:text-2xl">{currentMission.title[locale]}</h2>
                    <p className={`mt-2 text-sm leading-7 sm:text-[15px] ${dark ? "text-slate-300/75" : "text-slate-600"}`}>{currentMission.description[locale]}</p>

                    {feedback && currentMission.id === "military" && <div role="status" className={`mt-4 rounded-lg border-l-2 px-3 py-2 text-sm leading-6 ${dark ? "border-sky-300 bg-sky-300/5 text-sky-100/85" : "border-sky-500 bg-sky-50 text-sky-800"}`}>{feedback}</div>}

                    <div className={`mt-6 flex items-baseline justify-between border-b pb-2 ${dark ? "border-white/10" : "border-slate-200"}`}>
                      <h3 className="text-sm font-semibold">{zh ? "完成步骤" : "Steps"}</h3>
                      <span className={`text-[11px] ${dark ? "text-slate-300/45" : "text-slate-400"}`}>{zh ? "按顺序完成核心项" : "Complete core steps"}</span>
                    </div>
                    <div>
                      {currentMission.items.map((item, index) => {
                        const done = Boolean(progress[item.key]);
                        const ariaDone = done ? (zh ? "已完成" : "Completed") : (zh ? "未完成" : "Not completed");
                        return (
                          <div key={`${item.key}-${index}`} className={`grid grid-cols-[30px_minmax(0,1fr)] gap-x-3 border-b py-4 sm:grid-cols-[34px_minmax(0,1fr)] sm:py-5 ${dark ? "border-white/10" : "border-slate-200"}`}>
                            <span aria-label={ariaDone} className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold sm:h-8 sm:w-8 ${done ? "border-emerald-400 bg-emerald-400/15 text-emerald-400" : dark ? "border-white/30 text-transparent" : "border-slate-400 text-transparent"}`}>{done ? "✓" : "•"}</span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <h4 className={`text-[15px] font-semibold leading-6 sm:text-base ${done ? (dark ? "text-slate-100/60" : "text-slate-500") : ""}`}>{item.title[locale]}</h4>
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.optional ? (dark ? "bg-violet-300/10 text-violet-200" : "bg-violet-100 text-violet-700") : (dark ? "bg-amber-200/10 text-amber-200" : "bg-amber-100 text-amber-800")}`}>{item.optional ? (zh ? "选做" : "Optional") : (zh ? "核心" : "Core")}</span>
                              </div>
                              <p className={`mt-1.5 text-[13px] leading-7 sm:text-sm ${dark ? "text-slate-300/70" : "text-slate-600"}`}>{item.description[locale]}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                              <button type="button" onClick={() => startGuide(item)} className={`min-h-9 text-sm font-medium underline-offset-4 hover:underline ${done ? (dark ? "text-emerald-300" : "text-emerald-700") : (dark ? "text-sky-300" : "text-blue-700")}`}>{item.key === "degree-guide" ? (done ? (zh ? "再次阅读" : "Read again") : (zh ? "查看内容" : "Read guide")) : done ? (zh ? "重新查看引导" : "View guide again") : (zh ? "开始引导" : "Start guide")}</button>
                                {item.checkSemester && !done && <button type="button" onClick={checkSemester} className={`min-h-9 rounded-lg border px-3 text-xs font-semibold ${dark ? "border-amber-200/25 bg-amber-100/5 text-amber-100 hover:bg-amber-100/10" : "border-amber-500/30 bg-amber-50 text-amber-800 hover:bg-amber-100"}`}>{zh ? "检查当前学期" : "Check semester"}</button>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {currentMission.id === "explore-ai" && <p className={`mt-4 text-xs leading-6 ${dark ? "text-amber-100/65" : "text-amber-800"}`}>{zh ? "发送问题会消耗每日使用额度；本任务只需打开页面查看，不会替你发送问题。" : "Sending a question uses daily quota. This task only opens the page and never submits a question for you."}</p>}
                  </article>
                  <QuestScrollbar targetRef={detailScrollRef} dark={dark} locale={locale} scrollId={currentMission.id} />
                  </div>
                </div>
              </>
            )}
            {showRewardCelebration && (
              <div
                className="fixed inset-0 z-[10003] flex items-center justify-center bg-[#070c12]/70 p-5 backdrop-blur-sm"
                role="dialog"
                aria-modal="true"
                aria-label={zh ? "获得规划启程奖章" : "Planning Launch medal awarded"}
                onClick={(event) => { event.stopPropagation(); setShowRewardCelebration(false); }}
              >
                <div className={`flex w-full max-w-sm flex-col items-center rounded-3xl border px-7 py-8 text-center shadow-2xl ${dark ? "border-amber-200/30 bg-[#111c28] text-slate-100" : "border-amber-300 bg-white text-slate-900"}`}>
                  <img src={isMobile ? mobileMedalImage : desktopMedalImage} alt="" aria-hidden="true" className="mb-4 h-28 w-24 animate-[bounce_0.85s_ease-in-out_2] object-contain" />
                  <h2 className="text-xl font-bold">{zh ? "获得「规划启程」奖章" : "You earned the Planning Launch medal"}</h2>
                  <p className={`mt-2 text-sm leading-6 ${dark ? "text-slate-300/70" : "text-slate-600"}`}>{zh ? "三个核心任务都已完成，愿这份规划帮助你从容开启新的学期。" : "You completed all three core missions. We hope your plan helps you start the semester with confidence."}</p>
                  <button type="button" onClick={(event) => { event.stopPropagation(); setShowRewardCelebration(false); }} className={`mt-6 rounded-full border px-5 py-2 text-sm font-semibold ${dark ? "border-amber-200/30 bg-amber-100/10 text-amber-100 hover:bg-amber-100/15" : "border-amber-500/30 bg-amber-50 text-amber-800 hover:bg-amber-100"}`}>{zh ? "继续探索" : "Continue"}</button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}

function MissionNav({
  title,
  items,
  selectedId,
  progress,
  onSelect,
  dark,
  locale,
  mobile,
}: {
  title: string;
  items: Mission[];
  selectedId: string;
  progress: Partial<Record<LaunchTaskProgressKey, boolean>>;
  onSelect: (id: string) => void;
  dark: boolean;
  locale: "zh" | "en";
  mobile?: boolean;
}) {
  const zh = locale === "zh";
  return (
    <div className={`min-w-0 ${mobile ? "w-full" : ""}`}>
      <div className={`hidden pb-2 text-[10px] font-semibold uppercase tracking-[.18em] sm:block ${dark ? "text-slate-300/45" : "text-slate-400"}`}>{title}</div>
      <div className={`min-h-0 ${mobile ? "flex h-[86px] w-full min-h-[86px] shrink-0 snap-x snap-mandatory touch-pan-x gap-0 overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "flex flex-col gap-1 overflow-y-auto"}`}>
        {items.map((mission) => {
          const countedItems = mission.optionalGroup ? mission.items : mission.items.filter((item) => !item.optional);
          const done = countedItems.filter((item) => progress[item.key]).length;
          const allDone = countedItems.length > 0 && done === countedItems.length;
          const active = selectedId === mission.id;
          return (
            <button
              key={mission.id}
              type="button"
              onClick={(event) => {
                if (mobile) event.currentTarget.scrollIntoView({block: "nearest", inline: "nearest", behavior: "smooth"});
                onSelect(mission.id);
              }}
              aria-current={active ? "page" : undefined}
              className={`group flex ${mobile ? "min-h-[70px] w-[76vw] shrink-0 snap-start items-center gap-2.5 border-b-2 px-2" : "min-h-[72px] flex-none items-center gap-2.5 rounded-lg border-l-2 px-3"} text-left transition-colors ${active ? (mobile ? (mission.optionalGroup ? "border-violet-400" : "border-amber-300") : (dark ? "border-l-amber-200/70 bg-amber-100/[0.06]" : "border-l-amber-600 bg-amber-50/70")) : (mobile ? "border-transparent" : (dark ? "border-l-transparent hover:bg-white/[0.04]" : "border-l-transparent hover:bg-slate-100"))}`}
            >
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${mission.optionalGroup ? (dark ? "bg-violet-300/10 text-violet-200" : "bg-violet-100 text-violet-700") : (dark ? "bg-amber-200/10 text-amber-100" : "bg-amber-100 text-amber-800")}`}>
                <MissionIcon missionId={mission.id} />
              </span>
              <span className="min-w-0 flex-1">
                {mobile && <small className={`mb-0.5 block text-[9px] font-semibold ${mission.optionalGroup ? (dark ? "text-violet-200/70" : "text-violet-700") : (dark ? "text-amber-100/70" : "text-amber-800")}`}>{mission.optionalGroup ? (zh ? "自由探索" : "Explore") : (zh ? "核心任务" : "Core mission")}</small>}
                <strong className={`block text-[13px] font-semibold leading-[1.35] sm:text-sm ${dark ? "text-slate-100" : "text-slate-800"}`}>{mission.title[locale]}</strong>
                <small className={`mt-1 block text-[10px] leading-tight sm:text-[11px] ${dark ? "text-slate-300/55" : "text-slate-500"}`}>{mission.subtitle[locale]}</small>
              </span>
              <span className={`shrink-0 text-right text-[10px] tabular-nums ${allDone ? (dark ? "text-emerald-300" : "text-emerald-700") : (dark ? "text-slate-300/50" : "text-slate-500")}`}>
                <span className={`mx-auto mb-1 flex h-[18px] w-[18px] items-center justify-center rounded-full border text-[10px] ${allDone ? "border-emerald-400 text-emerald-400" : dark ? "border-white/35" : "border-slate-400"}`}>{allDone ? "✓" : ""}</span>
                {done}/{countedItems.length}
              </span>
            </button>
          );
        })}
      </div>
      {mobile && <div className={`mt-0.5 text-right text-[9px] ${dark ? "text-slate-300/45" : "text-slate-500"}`}>{zh ? "左右滑动查看更多任务 →" : "Swipe to see more missions →"}</div>}
    </div>
  );
}

function QuestScrollbar({targetRef, dark, locale, scrollId}: {targetRef: RefObject<HTMLDivElement | null>; dark: boolean; locale: "zh" | "en"; scrollId: string}) {
  const railRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{pointerY: number; scrollTop: number} | null>(null);
  const [metrics, setMetrics] = useState({scrollTop: 0, viewport: 0, content: 0});

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;
    const update = () => setMetrics({scrollTop: target.scrollTop, viewport: target.clientHeight, content: target.scrollHeight});
    update();
    target.addEventListener("scroll", update, {passive: true});
    window.addEventListener("resize", update);
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resizeObserver?.observe(target);
    if (target.firstElementChild instanceof HTMLElement) resizeObserver?.observe(target.firstElementChild);
    const mutationObserver = new MutationObserver(update);
    mutationObserver.observe(target, {childList: true, subtree: true, characterData: true});
    return () => {
      target.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
    };
  }, [targetRef, scrollId]);

  const maxScroll = Math.max(0, metrics.content - metrics.viewport);
  const hasOverflow = maxScroll > 1;
  const railHeight = Math.max(0, metrics.viewport - 24);
  const thumbHeight = hasOverflow ? Math.min(railHeight, Math.max(42, railHeight * (metrics.viewport / metrics.content))) : railHeight;
  const thumbRange = Math.max(0, railHeight - thumbHeight);
  const thumbTop = maxScroll > 0 ? (metrics.scrollTop / maxScroll) * thumbRange : 0;

  const moveThumb = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const target = targetRef.current;
    if (!target) return;
    const deltaY = event.clientY - dragRef.current.pointerY;
    target.scrollTop = dragRef.current.scrollTop + (thumbRange > 0 ? deltaY / thumbRange : 0) * maxScroll;
  };

  return (
    <div
      ref={railRef}
      role="scrollbar"
      aria-label={locale === "zh" ? "任务详情滚动条" : "Mission details scrollbar"}
      aria-controls="launch-task-detail-scroll"
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={Math.round(maxScroll)}
      aria-valuenow={Math.round(Math.max(0, Math.min(maxScroll, metrics.scrollTop)))}
      tabIndex={hasOverflow ? 0 : -1}
      onPointerDown={(event) => {
        if (!hasOverflow || (event.target instanceof Element && event.target.closest("[data-scroll-thumb]"))) return;
        const target = targetRef.current;
        const rect = event.currentTarget.getBoundingClientRect();
        if (!target || rect.height <= 0) return;
        const localY = event.clientY - rect.top - thumbHeight / 2;
        target.scrollTop = Math.max(0, Math.min(1, localY / Math.max(1, thumbRange))) * maxScroll;
      }}
      onKeyDown={(event) => {
        const target = targetRef.current;
        if (!target) return;
        if (event.key === "ArrowDown") target.scrollTop += 48;
        else if (event.key === "ArrowUp") target.scrollTop -= 48;
        else if (event.key === "PageDown") target.scrollTop += target.clientHeight * 0.85;
        else if (event.key === "PageUp") target.scrollTop -= target.clientHeight * 0.85;
        else if (event.key === "Home") target.scrollTop = 0;
        else if (event.key === "End") target.scrollTop = target.scrollHeight;
        else return;
        event.preventDefault();
      }}
      className={`absolute bottom-4 right-1.5 top-4 z-[2] w-3 touch-none rounded-full outline-none transition-opacity sm:right-2 ${hasOverflow ? "opacity-100" : "pointer-events-none opacity-0"} ${dark ? "bg-white/[0.045] hover:bg-white/[0.08] focus-visible:ring-1 focus-visible:ring-amber-200/50" : "bg-slate-400/10 hover:bg-slate-400/20 focus-visible:ring-1 focus-visible:ring-amber-500/50"}`}
    >
      <span aria-hidden="true" className={`pointer-events-none absolute bottom-2 left-1/2 top-2 w-px -translate-x-1/2 ${dark ? "bg-amber-100/15" : "bg-amber-700/15"}`} />
      <div
        role="presentation"
        data-scroll-thumb
        onPointerDown={(event) => {
          if (!hasOverflow) return;
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.setPointerCapture(event.pointerId);
          dragRef.current = {pointerY: event.clientY, scrollTop: targetRef.current?.scrollTop ?? 0};
        }}
        onPointerMove={moveThumb}
        onPointerUp={() => { dragRef.current = null; }}
        onPointerCancel={() => { dragRef.current = null; }}
        onLostPointerCapture={() => { dragRef.current = null; }}
        className={`absolute left-[3px] right-[3px] cursor-grab rounded-full border shadow-sm transition-[background-color,box-shadow] active:cursor-grabbing ${dark ? "border-amber-100/25 bg-gradient-to-b from-amber-100/55 via-amber-300/65 to-amber-500/55 hover:from-amber-100/75 hover:via-amber-300/80 hover:to-amber-500/75" : "border-amber-700/20 bg-gradient-to-b from-amber-400/85 via-amber-500/90 to-amber-600/85 hover:from-amber-400 hover:via-amber-500 hover:to-amber-600"}`}
        style={{height: thumbHeight, top: thumbTop}}
      />
    </div>
  );
}

function MissionIcon({missionId}: {missionId: string}) {
  const common = {width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const};
  if (missionId === "military") return <svg {...common}><path d="M4 5.5 9 4l3 1 3-1 5 1.5v13L15 20l-3-1-3 1-5-1.5v-13Z"/><path d="M12 5v14M7.5 9l2 2 3.8-4"/></svg>;
  if (missionId === "curriculum") return <svg {...common}><circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="m8 7 3 8m5-8-3 8M8 6h8"/></svg>;
  if (missionId === "degree") return <svg {...common}><path d="M4 19V5m0 14h16M8 15l3-4 3 2 4-6"/><path d="M16 7h2v2"/></svg>;
  if (missionId === "explore-ai") return <svg {...common}><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/><circle cx="12" cy="12" r="4"/></svg>;
  return <svg {...common}><path d="M3 5.5h18v13H3z"/><path d="M7 9h10m-10 4h7"/><path d="m16.5 16 1.5 1.5 3-3"/></svg>;
}
