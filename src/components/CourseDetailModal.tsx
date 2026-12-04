import {useEffect, useMemo, useState} from "react";
import {useSchemeData} from "@/data/schemeStore";
import {useTName} from "@/hooks/useCurriculumData";
import {useLocale} from "@/i18n/LocaleContext";
import {useAppTheme} from "@/theme/ThemeContext";
import {ATTR_LABELS, ATTR_LABELS_EN} from "@/utils/recommend";
import enData from "@/data/courses_en.json";

interface ReviewTopicSummary {
  name: string;
  review_count: number;
}

const FOUNDATION_ZH: Record<string, string> = {
  MATH_BASIS: "数学基础",
  PHY_BASIS: "物理基础",
  CS_BASIS: "信智基础",
  ME_BASIS: "机电基础",
  COMP_BASIS: "计算基础",
  OR_STAT: "运筹统计",
  MECH_BASIS: "力学基础",
  SHUYUAN_GE: "书院通识",
  SHIJIAN: "进阶实践",
};

const FOUNDATION_EN: Record<string, string> = {
  MATH_BASIS: "Math Found.",
  PHY_BASIS: "Physics Found.",
  CS_BASIS: "CS & AI Found.",
  ME_BASIS: "ME Found.",
  COMP_BASIS: "Computing",
  OR_STAT: "OR & Stat.",
  MECH_BASIS: "Mech. Found.",
  SHUYUAN_GE: "Academy GE",
  SHIJIAN: "Practice",
};

const abbreviateSemester = (semester: string) => semester
  .replace("·开学前（军训）", "军")
  .replace("·秋季", "秋")
  .replace("·春季", "春")
  .replace("·夏季", "夏");

/** Review matching is exact except for a numeric course-sequence suffix, e.g. (1) / （1）. */
const normalizeReviewCourseName = (name: string) => name.replace(/[（(]\s*\d+\s*[）)]/g, "").trim();

export default function CourseDetailModal({courseId, onClose}: {courseId: string; onClose: () => void}) {
  const {structuredData} = useSchemeData();
  const {tName, tSemester, locale} = useTName();
  const {t} = useLocale();
  const {theme} = useAppTheme();
  const zh = locale === "zh";
  const isDark = theme === "dark";
  const [reviewCount, setReviewCount] = useState<number | null>(null);
  const [reviewLoadFailed, setReviewLoadFailed] = useState(false);

  const course = useMemo(
    () => structuredData.courses.find((item) => item.course_id === courseId) ?? null,
    [structuredData, courseId],
  );

  const detail = useMemo(() => {
    if (!course) return null;
    const groupsById = new Map(structuredData.course_groups.map((group) => [group.group_id, group]));
    const courseGroups = structuredData.group_courses
      .filter((entry) => entry.course_ids.includes(courseId))
      .map((entry) => groupsById.get(entry.group_id))
      .filter((group): group is NonNullable<typeof group> => !!group);
    const moduleType = (moduleId: number) => moduleId <= 3 ? "I" : moduleId <= 8 ? "II" : "III";
    const categories = [...new Set(courseGroups.map((group) => {
      if (group.module_id === null) {
        const labels = zh ? FOUNDATION_ZH : FOUNDATION_EN;
        return labels[group.group_code] ?? group.name;
      }
      return zh ? `${moduleType(group.module_id)}类${group.group_code}` : `${moduleType(group.module_id)}-${group.group_code}`;
    }))];

    const semesters = [...new Set(structuredData.semester_courses
      .filter((item) => item.course_id === courseId)
      .map((item) => item.semester))];
    const prereqIds = structuredData.course_prerequisites
      .filter((item) => item.course_id === courseId)
      .map((item) => item.prereq_course_id);
    const courseById = new Map(structuredData.courses.map((item) => [item.course_id, item]));
    const prerequisites = prereqIds.map((id) => {
      const prerequisite = courseById.get(id);
      return prerequisite ? tName(id, prerequisite.name) : id;
    });

    const choiceSetIds = structuredData.choice_set_courses
      .filter((item) => item.course_id === courseId)
      .map((item) => item.set_id);
    const choiceSets = choiceSetIds.flatMap((id) => {
      const choiceSet = structuredData.choice_sets.find((item) => item.set_id === id);
      if (!choiceSet) return [];
      const siblings = structuredData.choice_set_courses
        .filter((item) => item.set_id === id && item.course_id !== courseId)
        .map((item) => {
          const sibling = courseById.get(item.course_id);
          return sibling ? tName(item.course_id, sibling.name) : item.course_id;
        });
      return [{name: choiceSet.name, maxSelect: choiceSet.max_select, siblings}];
    });

    const attrKey = course.course_attr ?? "";
    const attrLabel = attrKey
      ? (zh ? ATTR_LABELS[attrKey] ?? attrKey : ATTR_LABELS_EN[attrKey] ?? attrKey)
      : "—";
    const attribute = attrKey === "prof_required" && course.prof_note
      ? (zh ? `${attrLabel}（${course.prof_note}）` : `${attrLabel} (${course.prof_note})`)
      : attrLabel;
    const enName = (enData.courses as Record<string, string>)[courseId];

    return {
      title: tName(courseId, course.name),
      enName,
      credits: String(course.credits ?? "—"),
      categories: categories.length ? categories.join(", ") : "—",
      attribute,
      semesters: semesters.length
        ? semesters.map((semester) => zh ? abbreviateSemester(semester) : tSemester(semester)).join(", ")
        : "—",
      prerequisites: prerequisites.length ? prerequisites.join("; ") : "—",
      choiceSets,
    };
  }, [structuredData, course, courseId, tName, tSemester, zh]);

  useEffect(() => {
    const controller = new AbortController();
    setReviewCount(null);
    setReviewLoadFailed(false);
    fetch("/vote/reviews/init", {signal: controller.signal})
      .then(async (response) => {
        if (!response.ok) throw new Error(`http_${response.status}`);
        return response.json() as Promise<{topics?: ReviewTopicSummary[]}>;
      })
      .then((data) => {
        const target = course?.name;
        if (!target || !Array.isArray(data.topics)) throw new Error("invalid_review_index");
        const normalizedTarget = normalizeReviewCourseName(target);
        const count = data.topics.reduce((total, topic) => (
          normalizeReviewCourseName(topic.name) === normalizedTarget
            ? total + Math.max(0, Number(topic.review_count) || 0)
            : total
        ), 0);
        setReviewCount(count);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setReviewLoadFailed(true);
      });
    return () => controller.abort();
  }, [course?.name, courseId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!course || !detail) return null;

  const borderCls = isDark ? "border-white/10" : "border-gray-200";
  const titleCls = isDark ? "text-white/90" : "text-gray-800";
  const bodyCls = isDark ? "text-white/75" : "text-gray-700";
  const mutedCls = isDark ? "text-white/45" : "text-gray-500";
  const sectionCls = isDark ? "bg-white/[0.04]" : "bg-gray-50";
  const row = (label: string, value: string) => (
    <div key={label} className="flex items-start justify-between gap-4">
      <span className={`shrink-0 ${mutedCls}`}>{label}</span>
      <span className={`max-w-[72%] text-right break-words ${bodyCls}`}>{value}</span>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto p-4 pt-12"
      style={{background: isDark ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.2)"}}
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={detail.title}
        className={`w-full max-w-md overflow-hidden rounded-xl border shadow-2xl ${isDark ? "bg-[#1e1e2a]" : "bg-white"} ${borderCls}`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className={`flex items-center justify-between gap-3 border-b px-4 py-3 ${borderCls}`}>
          <h2 className={`min-w-0 text-sm font-semibold ${titleCls}`}>{detail.title}</h2>
          <button
            type="button"
            aria-label={zh ? "关闭课程详情" : "Close course details"}
            onClick={onClose}
            className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border-none transition-colors ${isDark ? "text-white/60 hover:bg-white/10" : "text-gray-400 hover:bg-gray-100"}`}
          >✕</button>
        </header>
        <div className={`max-h-[calc(100dvh-7rem)] overflow-y-auto px-4 py-3 text-xs ${bodyCls}`}>
          <div className="flex flex-col gap-2">
            {row(zh ? "课程编号" : "Course code", courseId.startsWith("NEW") ? (zh ? "新开课" : "New") : courseId)}
            {zh && detail.enName && row(zh ? "英文名称" : "English name", detail.enName)}
            {row(t("workspace.colCredits"), detail.credits)}
            {row(t("workspace.colCategory"), detail.categories)}
            {row(zh ? "修读属性" : "Attribute", detail.attribute)}
            {row(zh ? "推荐学期" : "Semester", detail.semesters)}
            {detail.choiceSets.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className={mutedCls}>{zh ? "多选一关系" : "Mutual Exclusion"}</span>
                {detail.choiceSets.map((set, index) => (
                  <div key={`${set.name}-${index}`} className={`rounded-md px-2 py-1.5 ${isDark ? "bg-yellow-500/10 text-yellow-200" : "bg-yellow-50 text-yellow-800"}`}>
                    <span className="font-medium">{set.name}（{set.maxSelect}选1）</span>
                    {set.siblings.length > 0 && <span>：{set.siblings.join("、")}</span>}
                  </div>
                ))}
              </div>
            )}
            {row(zh ? "先修课程" : "Prerequisites", detail.prerequisites)}
          </div>

          <section className={`mt-3 rounded-lg border px-3 py-2.5 ${borderCls} ${sectionCls}`}>
            <div className={`mb-1 font-semibold ${titleCls}`}>{zh ? "课程评价" : "Course Reviews"}</div>
            <div className={mutedCls}>
              {reviewLoadFailed
                ? (zh ? "评价数量暂时无法获取" : "Review count is temporarily unavailable")
                : reviewCount === null
                  ? (zh ? "正在读取公开评价数量…" : "Loading published review count…")
                  : reviewCount === 0
                    ? (zh ? "暂无公开评价" : "No published reviews yet")
                    : (zh ? `已有 ${reviewCount} 条公开评价` : `${reviewCount} published review${reviewCount === 1 ? "" : "s"}`)}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
