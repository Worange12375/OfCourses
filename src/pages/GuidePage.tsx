import {useEffect, useId, useMemo, useRef, useState, type ReactNode} from "react";
import {useLocale} from "../i18n/LocaleContext";
import {useAppTheme} from "../theme/ThemeContext";

import {
  GUIDE_ZH,
  GUIDE_EN,
  type GuideId,
  type GuideDevice,
  type GuideFocusRect,
  type GuideFocus,
  type GuideImage,
  type GuideBlock,
  type GuideSection,
  type GuideArticle,
} from "../data/guideContent";

interface Props {mobile: boolean; active: boolean; initialSection: string; onSectionChange: (section: string) => void;}

function sectionBlocks(section: GuideSection, device?: GuideDevice): GuideBlock[] {
  const blocks = section.blocks ?? [
    ...(section.paragraphs ?? []).map((text): GuideBlock => ({type: "paragraph", text})),
    ...(section.steps ?? []).map((text): GuideBlock => ({type: "step", text})),
    ...(section.images ?? []).map((image): GuideBlock => ({type: "image", image})),
  ];
  if (!device) return blocks;
  return blocks.filter((block) => {
    if (block.type !== "image") return true;
    const filename = block.image.filename.toLowerCase();
    const imageDevice = /-mobile\.(png|jpe?g|webp|svg)$/.test(filename) ? "mobile"
      : /-pc\.(png|jpe?g|webp|svg)$/.test(filename) ? "pc"
        : null;
    return imageDevice === null || imageDevice === device;
  });
}

const GUIDE_EN_BY_ID = new Map<GuideId, GuideArticle>(GUIDE_EN.map((article) => [article.id, article]));

const GUIDE_EN_ARTICLES: GuideArticle[] = GUIDE_ZH.map((chineseArticle) => {
  const englishArticle = GUIDE_EN_BY_ID.get(chineseArticle.id);
  if (!englishArticle) {
    return {
      id: chineseArticle.id,
      category: "Guide",
      title: chineseArticle.id,
      summary: "This topic is being prepared in English.",
      sections: [],
    };
  }

  const sections: GuideSection[] = englishArticle.sections.map((section, sectionIndex) => {
    const sourceSection = chineseArticle.sections[sectionIndex];
    const sourceBlocks = sourceSection ? sectionBlocks(sourceSection) : [];
    const translatedBlocks = sectionBlocks(section).filter((block) => block.type !== "image");
    const sourceTextCount = sourceBlocks.filter((block) => block.type !== "image").length;
    const imagePositions: Array<{
      position: number;
      block: Extract<GuideBlock, {type: "image"}>;
    }> = [];
    let sourceTextBefore = 0;
    for (const block of sourceBlocks) {
      if (block.type === "image") {
        const position = sourceTextCount === 0
          ? 0
          : Math.round((sourceTextBefore / sourceTextCount) * translatedBlocks.length);
        imagePositions.push({position, block});
      } else {
        sourceTextBefore += 1;
      }
    }

    const blocks: GuideBlock[] = [];
    let imageIndex = 0;
    for (let position = 0; position <= translatedBlocks.length; position += 1) {
      while (imageIndex < imagePositions.length && imagePositions[imageIndex].position <= position) {
        blocks.push(imagePositions[imageIndex].block);
        imageIndex += 1;
      }
      if (position < translatedBlocks.length) blocks.push(translatedBlocks[position]);
    }
    return {heading: section.heading, blocks};
  });

  return {...englishArticle, sections: sections.filter((section) => (section.blocks?.length ?? 0) > 0)};
});

function guideImageForView(image: GuideImage, articleId: GuideId, device: GuideDevice, zh: boolean): GuideImage {
  if (zh) return image;
  const caption = GUIDE_EN_IMAGE_CAPTIONS_BY_INSTANCE[`${articleId}:${image.number}`]
    ?? GUIDE_EN_IMAGE_CAPTIONS[image.filename]
    ?? image.caption;
  const englishFile = device === "pc" ? GUIDE_EN_IMAGE_FILES[image.filename] : GUIDE_EN_MOBILE_IMAGE_FILES[image.filename];
  const languageNote = englishFile
    ? ""
    : device === "mobile"
      ? " (Chinese interface)"
      : " (Chinese interface; English screenshot unavailable)";
  const focus = GUIDE_EN_IMAGE_FOCUS_BY_INSTANCE[`${articleId}:${image.number}`]
    ?? GUIDE_EN_IMAGE_FOCUS[`${articleId}:${image.filename}`]
    ?? GUIDE_EN_IMAGE_FOCUS[image.filename]
    ?? image.focus
    ?? GUIDE_IMAGE_FOCUS[image.filename];

  return {
    ...image,
    caption: `${caption}${languageNote}`,
    alt: `${caption}${languageNote}`,
    src: englishFile ? `/wiki/${englishFile}` : undefined,
    focus,
  };
}

function guideBlocksForView(section: GuideSection, articleId: GuideId, device: GuideDevice, zh: boolean): GuideBlock[] {
  return sectionBlocks(section, device).map((block) => block.type === "image"
    ? {...block, image: guideImageForView(block.image, articleId, device, zh)}
    : block);
}

function blockText(block: Exclude<GuideBlock, {type: "image"}>, device: GuideDevice): string {
  const deviceNote = block.deviceText?.[device];
  return deviceNote ? `${block.text} ${deviceNote}` : block.text;
}

type GuideSearchHit = {
  article: GuideArticle;
  sectionIndex: number | null;
  location: string;
  excerpt: string;
};

const normalizeGuideSearchText = (value: string) => value.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();

function makeGuideExcerpt(source: string, query: string): string {
  const text = source.replace(/\s+/g, " ").trim();
  const index = normalizeGuideSearchText(text).indexOf(normalizeGuideSearchText(query));
  if (index < 0) return text.length > 100 ? `${text.slice(0, 100)}…` : text;
  const start = Math.max(0, index - 34);
  const end = Math.min(text.length, index + query.trim().length + 58);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

function findGuideSearchHits(articles: GuideArticle[], query: string, device: GuideDevice, zh: boolean): GuideSearchHit[] {
  const normalizedQuery = normalizeGuideSearchText(query);
  if (!normalizedQuery) return [];

  const hits: GuideSearchHit[] = [];
  for (const article of articles) {
    const headingText = [article.title, article.summary, article.category].join(" ");
    if (normalizeGuideSearchText(headingText).includes(normalizedQuery)) {
      hits.push({
        article,
        sectionIndex: null,
        location: zh ? "标题或简介" : "Title or summary",
        excerpt: makeGuideExcerpt(headingText, query),
      });
      continue;
    }

    article.sections.forEach((section, sectionIndex) => {
      const visibleBlocks = guideBlocksForView(section, article.id, device, zh);
      const searchableParts = [section.heading, ...visibleBlocks.map((block) => block.type === "image"
        ? `${block.image.number} ${block.image.caption} ${block.image.alt ?? ""}`
        : blockText(block, device))];
      const match = searchableParts.find((part) => normalizeGuideSearchText(part).includes(normalizedQuery));
      if (match) {
        hits.push({
          article,
          sectionIndex,
          location: section.heading,
          excerpt: makeGuideExcerpt(match, query),
        });
      }
    });
  }
  return hits;
}

function guideEntryText(id: GuideId, device: GuideDevice, zh: boolean): string | null {
  const workspaceTopics: GuideId[] = ["getting-started", "workspace", "workspace-data", "workspace-history", "workspace-planning", "workspace-search", "workspace-validation", "workspace-custom-courses"];
  const targets: Partial<Record<GuideId, {zh: string; en: string; parent?: {zh: string; en: string}}>> = {
    "site-navigation": {zh: "主导航和全站入口", en: "the main navigation and site-wide controls"},
    workspace: {zh: "工作台", en: "Workspace"},
    "workspace-data": {zh: "方案管理", en: "Plans"},
    "workspace-history": {zh: "历史记录", en: "Course History"},
    "workspace-planning": {zh: "预选课程", en: "Preselected Courses"},
    "workspace-search": {zh: "课程目录", en: "Course Catalog"},
    "workspace-validation": {zh: "预选课程", en: "Preselected Courses"},
    "workspace-custom-courses": {zh: "预选课程", en: "Preselected Courses"},
    curriculum: {zh: "培养方案", en: "Curriculum"},
    "curriculum-map": {zh: "导图", en: "Map"},
    "tools-overview": {zh: "综合工具", en: "Tools"},
    degree: {zh: "学位评定", en: "Degree Evaluation", parent: {zh: "综合工具", en: "Tools"}},
    "ai-assistant": {zh: "AI 推荐助手", en: "AI Assistant", parent: {zh: "综合工具", en: "Tools"}},
    "course-reviews": {zh: "课程评价", en: "Course Reviews", parent: {zh: "综合工具", en: "Tools"}},
    accounts: {zh: "账号按钮或登录入口", en: "the account or sign-in control"},
    settings: {zh: "设置入口", en: "Settings"},
    messages: {zh: "导航栏信封", en: "the envelope in the navigation"},
    about: {zh: "关于我们", en: "About"},
    "help-system": {zh: "导航栏问号", en: "the question-mark help control"},
    faq: {zh: "使用指南左侧的主题目录或搜索框", en: "the topic list or search field in this guide"},
  };

  if (id === "getting-started") return null;
  if (id === "site-navigation") {
    return zh ? "本篇从你当前所在的 Wiki 页面开始；需要离开 Wiki 时，使用页面顶部或底部的主导航。"
      : "Start from this Wiki page. Use the main navigation at the top or bottom if you need to leave the guide.";
  }
  if (id === "faq") {
    return zh ? "先留在本页，用左侧主题目录或搜索框找到与你遇到的情况相同的条目。"
      : "Stay on this page and use the topic list or search field to find the matching issue.";
  }
  const target = targets[id];
  if (!target) return null;
  if (id === "settings") {
    return zh
      ? (device === "pc" ? "在页面顶部导航栏找到语言、主题和设备模式控件。" : "点击顶部栏右侧的齿轮，打开设置抽屉。")
      : (device === "pc" ? "Find the language, theme, and device controls in the top navigation." : "Tap the gear at the top right to open Settings.");
  }
  if (id === "accounts") {
    return zh
      ? (device === "pc" ? "在页面顶部点击“登录 / 注册”或账号按钮。" : "点击顶部栏中的“登录”按钮或账号头像。")
      : (device === "pc" ? "Select Sign in / Sign up or the account control in the top navigation." : "Tap Sign in or the account avatar in the top bar.");
  }
  if (id === "messages") {
    return zh
      ? (device === "pc" ? "点击页面顶部导航栏左侧的信封图标。" : "点击顶部栏中的信封图标。")
      : (device === "pc" ? "Select the envelope icon in the top navigation." : "Tap the envelope icon in the top bar.");
  }
  if (id === "help-system") {
    return zh
      ? (device === "pc" ? "点击页面顶部导航栏右侧的“？”按钮。" : "点击顶部栏中的“？”按钮。")
      : (device === "pc" ? "Select the “?” control at the top right." : "Tap the “?” control in the top bar.");
  }
  const nav = id === "curriculum" || id === "curriculum-map" ? {zh: "培养方案", en: "Curriculum"}
    : workspaceTopics.includes(id) ? {zh: "工作台", en: "Workspace"}
      : id === "about" ? {zh: "关于我们", en: "About"}
        : {zh: "综合工具", en: "Tools"};
  const navPosition = zh
    ? (device === "pc" ? "页面顶部主导航" : "页面底部主导航")
    : (device === "pc" ? "the top navigation" : "the bottom navigation");
  const navInstruction = zh ? `在${navPosition}点击“${nav.zh}”` : `Select ${nav.en} in ${navPosition}`;
  const destination = target.parent
    ? (zh ? `，再选择“${target.zh}”` : `, then select ${target.en}`)
    : (target.zh === nav.zh && target.en === nav.en ? "" : (zh ? `，再打开“${target.zh}”` : `, then open ${target.en}`));
  return `${navInstruction}${destination}。`;
}

const GUIDE_IMAGE_FOCUS: Record<string, GuideFocus> = {
  "wiki-account-entry-pc.png": {crop: {x: 3, y: 4, width: 94, height: 92}, boxes: [{x: 10, y: 14, width: 28, height: 8}], arrows: [{fromX: 52, fromY: 7, toX: 32, toY: 16}]},
  "wiki-account-entry-mobile.png": {crop: {x: 3, y: 11, width: 94, height: 72}, boxes: [{x: 9, y: 18, width: 29, height: 8}], arrows: [{fromX: 56, fromY: 14, toX: 31, toY: 19}]},
  "wiki-site-messages-pc.png": {crop: {x: 0, y: 0, width: 100, height: 65}, boxes: [{x: 20, y: 3, width: 5, height: 8}, {x: 20, y: 11, width: 44, height: 36}], arrows: [{fromX: 28, fromY: 8, toX: 33, toY: 13}]},
  "wiki-site-messages-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 51, y: 1, width: 8, height: 6}, {x: 4.5, y: 77.5, width: 91, height: 20}]},
  "wiki-settings-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 4, y: 18, width: 25, height: 64}, {x: 32.5, y: 18, width: 27, height: 64}, {x: 62, y: 18, width: 22, height: 64}]},
  "wiki-settings-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 24}, boxes: [{x: 91.3, y: 0.9, width: 7.3, height: 3.8}, {x: 0.3, y: 5.2, width: 99.4, height: 14.2}]},
  "wiki-curriculum-docs-01-pc.png": {crop: {x: 0, y: 0, width: 100, height: 28}, boxes: [{x: 24, y: 7, width: 74, height: 4}], arrows: [{fromX: 17, fromY: 20, toX: 45, toY: 9}]},
  "wiki-curriculum-docs-02-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 34}, boxes: [{x: 3, y: 6, width: 94, height: 4}], arrows: [{fromX: 49, fromY: 3, toX: 49, toY: 7}]},
  "wiki-curriculum-map-list-pc.png": {crop: {x: 0, y: 0, width: 100, height: 43}, boxes: [{x: 59.5, y: 0.8, width: 36.5, height: 5.4}, {x: 2.1, y: 7.1, width: 95.8, height: 3.9}, {x: 2.1, y: 12.7, width: 95.8, height: 9.2}]},
  "wiki-curriculum-map-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 40}, boxes: [{x: 49, y: 6, width: 45, height: 4.2}, {x: 2, y: 14.5, width: 94, height: 3.5}]},
  "wiki-curriculum-map-tree-pc.png": {crop: {x: 0, y: 0, width: 100, height: 88}, boxes: [{x: 60, y: 1, width: 36, height: 6}, {x: 50, y: 25, width: 36, height: 9}]},
  "wiki-tools-overview-pc.png": {crop: {x: 0, y: 0, width: 32, height: 40}, boxes: [{x: 1, y: 11, width: 11, height: 14}], arrows: [{fromX: 24, fromY: 8, toX: 9, toY: 12}]},
  "wiki-tools-overview-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 24}, boxes: [{x: 2, y: 6, width: 31, height: 5}, {x: 34, y: 6, width: 31, height: 5}, {x: 67, y: 6, width: 31, height: 5}]},
  "wiki-curriculum-map-relation-pc.png": {crop: {x: 0, y: 0, width: 100, height: 44}, boxes: [{x: 80, y: 1, width: 17, height: 6}, {x: 0, y: 6, width: 42, height: 24}]},
  "wiki-cloud-schemes-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 3, y: 13, width: 94, height: 15}, {x: 3, y: 34, width: 94, height: 11}, {x: 3, y: 46, width: 94, height: 7}], arrows: [{fromX: 92, fromY: 31, toX: 82, toY: 38}]},
  "wiki-cloud-schemes-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 1.5, y: 20.5, width: 97, height: 26.5}, {x: 1.5, y: 52.5, width: 97, height: 41}], arrows: [{fromX: 84, fromY: 48, toX: 74, toY: 54}]},
  "wiki-degree-source-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 4, y: 66, width: 22, height: 22}], arrows: [{fromX: 34, fromY: 53, toX: 19, toY: 68}]},
  "wiki-degree-source-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 62}, boxes: [{x: 11.5, y: 50.2, width: 77, height: 5.8}], arrows: [{fromX: 89, fromY: 44, toX: 75, toY: 50.7}]},
  "wiki-course-reviews-pc.png": {crop: {x: 0, y: 0, width: 100, height: 42}, boxes: [{x: 14, y: 16, width: 65, height: 5}], arrows: [{fromX: 77, fromY: 34, toX: 75, toY: 20}]},
  "wiki-course-reviews-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 70}, boxes: [{x: 2, y: 25.7, width: 96, height: 11.2}, {x: 2, y: 38, width: 96, height: 6.9}, {x: 2, y: 46.7, width: 96, height: 6.8}, {x: 2, y: 54.8, width: 96, height: 12.5}], arrows: [{fromX: 84, fromY: 44, toX: 91, toY: 50}]},
  "wiki-course-reviews-board-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 64, y: 10, width: 31, height: 20}, {x: 7, y: 31, width: 90, height: 52}], arrows: [{fromX: 62, fromY: 24, toX: 77, toY: 34}]},
  "wiki-course-reviews-board-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 67, y: 27, width: 29, height: 12}, {x: 6, y: 53, width: 90, height: 39}], arrows: [{fromX: 57, fromY: 37, toX: 74, toY: 58}]},
  "wiki-course-reviews-mine-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 3, y: 18, width: 94, height: 16}, {x: 3, y: 37, width: 94, height: 59}], arrows: [{fromX: 51, fromY: 34, toX: 51, toY: 40}]},
  "wiki-course-reviews-mine-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 4, y: 14, width: 92, height: 20}, {x: 4, y: 40, width: 92, height: 57}], arrows: [{fromX: 52, fromY: 35, toX: 52, toY: 42}]},
  "wiki-course-reviews-inbox-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 4, y: 29, width: 92, height: 67}]},
  "wiki-course-reviews-inbox-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 4, y: 29, width: 92, height: 67}]},
  "wiki-course-reviews-compose-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 4, y: 13, width: 92, height: 11}, {x: 4, y: 26, width: 92, height: 30}, {x: 4, y: 86, width: 11, height: 10}], arrows: [{fromX: 37, fromY: 8, toX: 34, toY: 15}, {fromX: 48, fromY: 62, toX: 11, toY: 88}]},
  "wiki-course-reviews-compose-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 5, y: 13, width: 90, height: 10}, {x: 5, y: 25, width: 90, height: 27}, {x: 5, y: 87, width: 15, height: 9}], arrows: [{fromX: 61, fromY: 8, toX: 43, toY: 15}, {fromX: 49, fromY: 76, toX: 13, toY: 89}]},
  "wiki-ai-assistant-pc.png": {crop: {x: 0, y: 0, width: 100, height: 85}, boxes: [{x: 5, y: 21, width: 92, height: 6}, {x: 44, y: 68, width: 13, height: 7}], arrows: [{fromX: 81, fromY: 31, toX: 54, toY: 69}]},
  "wiki-ai-assistant-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 82}, boxes: [{x: 8, y: 15, width: 84, height: 10}, {x: 33, y: 57, width: 34, height: 7}], arrows: [{fromX: 78, fromY: 42, toX: 51, toY: 59}]},
  "wiki-help-entry-pc.png": {crop: {x: 8, y: 0, width: 84, height: 100}, boxes: [{x: 15.5, y: 10.5, width: 69, height: 86}]},
  "wiki-help-entry-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 4, y: 19, width: 92, height: 77}], arrows: [{fromX: 89, fromY: 10, toX: 91, toY: 21}]},
  "wiki-workspace-custom-course-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 4, y: 35, width: 92, height: 59}], arrows: [{fromX: 18, fromY: 25, toX: 19, toY: 38}]},
  "wiki-workspace-validation-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 79.5, y: 9.3, width: 12, height: 3.8}, {x: 75.2, y: 27.5, width: 18.5, height: 3.4}, {x: 1.5, y: 82, width: 27, height: 12.5}]},
  "wiki-workspace-validation-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 38}, boxes: [{x: 31, y: 11.4, width: 19, height: 3.8}, {x: 10, y: 16.7, width: 82, height: 3.3}, {x: 49, y: 31.4, width: 40.5, height: 3.5}], underlines: [{fromX: 10.5, fromY: 31.1, toX: 30.2, toY: 31.1}]},
  "wiki-04-plan-import-preview-pc.png": {crop: {x: 15, y: 8, width: 70, height: 80}, boxes: [{x: 28.1, y: 73.4, width: 4.6, height: 3}, {x: 33.2, y: 73.4, width: 5.9, height: 3}]},
  "wiki-04-plan-import-preview-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 6.2, y: 92.2, width: 17.7, height: 3.1}, {x: 25.6, y: 92.2, width: 17.5, height: 3.1}], arrows: [{fromX: 71, fromY: 70, toX: 15, toY: 92.2}]},
};

const GUIDE_EN_IMAGE_FILES: Record<string, string> = {
  "wiki-01-home-pc.png": "wiki-01-home-pc-en.png",
  "wiki-03-plan-management-pc.png": "wiki-03-plan-management-pc-en.png",
  "wiki-05-workspace-overview-pc.png": "wiki-05-workspace-overview-pc-en.png",
  "wiki-workspace-search-pc.png": "wiki-05-workspace-overview-pc-en.png",
  "wiki-workspace-custom-course-pc.png": "wiki-05-workspace-overview-pc-en.png",
  "wiki-workspace-validation-pc.png": "wiki-workspace-validation-pc-en.png",
  "wiki-04-plan-import-preview-pc.png": "wiki-04-plan-import-preview-pc-en.png",
  "wiki-settings-pc.png": "wiki-01-home-pc-en.png",
  "wiki-help-entry-pc.png": "wiki-01-home-pc-en.png",
  "wiki-curriculum-docs-01-pc.png": "wiki-curriculum-docs-01-pc-en.png",
  "wiki-tools-overview-pc.png": "wiki-tools-overview-pc-en.png",
  "wiki-degree-source-pc.png": "wiki-tools-overview-pc-en.png",
  "wiki-ai-assistant-pc.png": "wiki-ai-assistant-pc-en.png",
};

const GUIDE_EN_MOBILE_IMAGE_FILES: Record<string, string> = {
  "wiki-02-home-mobile.png": "wiki-02-home-mobile-en.png",
  "wiki-03-plan-management-mobile.png": "wiki-03-plan-management-mobile-en.png",
  "wiki-04-plan-import-preview-mobile.png": "wiki-04-plan-import-preview-mobile-en.png",
  "wiki-06-workspace-overview-mobile.png": "wiki-06-workspace-overview-mobile-en.png",
  "wiki-workspace-validation-mobile.png": "wiki-workspace-validation-mobile-en.png",
  "wiki-workspace-search-mobile.png": "wiki-06-workspace-overview-mobile-en.png",
  "wiki-curriculum-map-mobile.png": "wiki-curriculum-map-mobile-en.png",
  "wiki-tools-overview-mobile.png": "wiki-tools-overview-mobile-en.png",
  "wiki-degree-source-mobile.png": "wiki-tools-overview-mobile-en.png",
  "wiki-ai-assistant-mobile.png": "wiki-ai-assistant-mobile-en.png",
};

const GUIDE_EN_IMAGE_CAPTIONS: Record<string, string> = {
  "wiki-01-home-pc.png": "PC: Open Workspace from the home page.",
  "wiki-02-home-mobile.png": "Mobile: Open Workspace from the bottom navigation.",
  "wiki-05-workspace-overview-pc.png": "PC: Course History, Course Selection, and the Catalog.",
  "wiki-06-workspace-overview-mobile.png": "Mobile: Switch between Course Selection and Course History.",
  "wiki-03-plan-management-pc.png": "PC: Open Plans next to Course History.",
  "wiki-03-plan-management-mobile.png": "Mobile: Open Plans and find the local JSON backup controls.",
  "wiki-04-plan-import-preview-pc.png": "PC: Review import totals and choose merge or overwrite.",
  "wiki-04-plan-import-preview-mobile.png": "Mobile: Choose merge or overwrite at the bottom of the import preview.",
  "wiki-workspace-validation-pc.png": "PC: Review the selected semester, course credits, and Save to History action.",
  "wiki-workspace-validation-mobile.png": "Mobile: Review the selected semester, course credits, and Save to History action.",
  "wiki-workspace-search-pc.png": "PC: Find a course in the Catalog search field.",
  "wiki-workspace-search-mobile.png": "Mobile: Open search and filters in the Catalog.",
  "wiki-cloud-schemes-pc.png": "PC: Review local backup and cloud plan controls.",
  "wiki-cloud-schemes-mobile.png": "Mobile: Review local backup and cloud plan controls.",
  "wiki-account-entry-pc.png": "PC: Open the account and sign-in controls.",
  "wiki-account-entry-mobile.png": "Mobile: Open the account and sign-in controls.",
  "wiki-settings-pc.png": "PC: Language, theme, device mode, and help controls.",
  "wiki-settings-mobile.png": "Mobile: Open display settings from the top bar.",
  "wiki-help-entry-pc.png": "PC: Open the shared help entry from the navigation.",
  "wiki-help-entry-mobile.png": "Mobile: Choose between the walkthrough and the Wiki.",
  "wiki-site-messages-pc.png": "PC: Open the envelope to read site announcements.",
  "wiki-site-messages-mobile.png": "Mobile: The envelope opens the site announcement panel.",
  "wiki-about-page-pc.png": "PC: Read project information and find the feedback channel.",
  "wiki-about-page-mobile.png": "Mobile: Read project information and find the feedback channel.",
  "wiki-curriculum-docs-01-pc.png": "PC: Search curriculum documents and switch document tabs.",
  "wiki-curriculum-docs-02-mobile.png": "Mobile: Search and browse curriculum documents.",
  "wiki-curriculum-map-list-pc.png": "PC: Browse modules and groups in Curriculum Map.",
  "wiki-curriculum-map-mobile.png": "Mobile: Switch map views and browse course groups.",
  "wiki-curriculum-map-tree-pc.png": "PC: Explore the curriculum hierarchy in Tree view.",
  "wiki-curriculum-map-relation-pc.png": "PC: Inspect course and group relationships.",
  "wiki-tools-overview-pc.png": "PC: Find Degree Evaluation, AI Assistant, and Course Reviews.",
  "wiki-tools-overview-mobile.png": "Mobile: Switch among the three Tools pages.",
  "wiki-degree-source-pc.png": "PC: Link Workspace data or a cloud plan to Degree Evaluation.",
  "wiki-degree-source-mobile.png": "Mobile: Choose a course-data source for Degree Evaluation.",
  "wiki-ai-assistant-pc.png": "PC: Check the data source and accept the Terms before chatting.",
  "wiki-ai-assistant-mobile.png": "Mobile: Check the data source and assistant controls.",
  "wiki-course-reviews-pc.png": "PC: Search courses, browse the hot list, and read reviews.",
  "wiki-course-reviews-mobile.png": "Mobile: Posting entry, hot list, search, and course index.",
  "wiki-course-reviews-compose-pc.png": "PC: Complete the review form and submit it for moderation.",
  "wiki-course-reviews-compose-mobile.png": "Mobile: Complete the review form and submit it for moderation.",
  "wiki-course-reviews-mine-pc.png": "PC: Review your post statuses and manage your reviews.",
  "wiki-course-reviews-mine-mobile.png": "Mobile: Review your post statuses and manage your reviews.",
  "wiki-course-reviews-inbox-pc.png": "PC: Open the personal Course Reviews inbox.",
  "wiki-course-reviews-inbox-mobile.png": "Mobile: Open the personal Course Reviews inbox.",
};

const GUIDE_EN_IMAGE_CAPTIONS_BY_INSTANCE: Record<string, string> = {
  "getting-started:07": "PC: Review the import preview and choose merge or overwrite.",
  "getting-started:08": "Mobile: Choose merge or overwrite at the bottom of the import preview.",
  "getting-started:09": "PC: Select the target semester in Course Selection.",
  "getting-started:10": "Mobile: Select the target semester in the Course Selection drawer.",
  "getting-started:15": "PC: Review the selected course and save the preselection to Course History.",
  "getting-started:16": "Mobile: Check credits and save the current preselection to Course History.",
  "workspace-validation:01": "PC: Review course credits and the prerequisite diagnostic in Workspace.",
  "workspace-validation:02": "Mobile: Review the selected course, credits, and save action in Course Selection.",
  "workspace-custom-courses:01": "PC: Find the custom course form in Course Selection.",
  "workspace-custom-courses:02": "Mobile: Find the custom course form below the selected courses.",
};

const GUIDE_EN_IMAGE_FOCUS: Record<string, GuideFocus> = {
  "wiki-03-plan-management-pc.png": {crop: {x: 0, y: 0, width: 75, height: 85}, boxes: [{x: 7.6, y: 9.5, width: 5.5, height: 3.8}], arrows: [{fromX: 22, fromY: 6, toX: 11, toY: 10}]},
  "wiki-03-plan-management-mobile.png": {crop: {x: 0, y: 10, width: 100, height: 90}, boxes: [{x: 3.5, y: 92.8, width: 15.5, height: 3.2}, {x: 20, y: 92.8, width: 15.8, height: 3.2}], arrows: [{fromX: 72, fromY: 83, toX: 13, toY: 92.8}]},
  "wiki-04-plan-import-preview-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 6.2, y: 92.2, width: 15, height: 3.1}, {x: 22.8, y: 92.2, width: 19.2, height: 3.1}]},
  "site-navigation:wiki-01-home-pc.png": {crop: {x: 0, y: 0, width: 100, height: 16}, boxes: [{x: 27, y: 1, width: 34, height: 4}], arrows: [{fromX: 22, fromY: 11, toX: 33, toY: 4}]},
  "wiki-02-home-mobile.png": {crop: {x: 0, y: 78, width: 100, height: 22}, boxes: [{x: 40, y: 94, width: 20, height: 5}], arrows: [{fromX: 70, fromY: 87, toX: 50, toY: 95}]},
  "wiki-06-workspace-overview-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 14, y: 90, width: 26, height: 4}, {x: 66, y: 90, width: 20, height: 4}]},
  "wiki-workspace-search-mobile.png": {crop: {x: 0, y: 6, width: 100, height: 32}, boxes: [{x: 2, y: 16, width: 34, height: 3.5}], arrows: [{fromX: 69, fromY: 11, toX: 31, toY: 17}]},
  "wiki-degree-source-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 42}, boxes: [{x: 10, y: 27, width: 30, height: 4}, {x: 42, y: 27, width: 31, height: 4}], arrows: [{fromX: 86, fromY: 21, toX: 56, toY: 29}]},
  "wiki-ai-assistant-mobile.png": {crop: {x: 0, y: 3, width: 100, height: 65}, boxes: [{x: 7, y: 21, width: 86, height: 7}, {x: 31, y: 55, width: 36, height: 5}], arrows: [{fromX: 86, fromY: 16, toX: 51, toY: 56}]},
  "wiki-01-home-pc.png": {crop: {x: 18, y: 25, width: 66, height: 55}, boxes: [{x: 41, y: 69, width: 10, height: 5}], arrows: [{fromX: 32, fromY: 62, toX: 44, toY: 70}]},
  "wiki-05-workspace-overview-pc.png": {crop: {x: 0, y: 0, width: 100, height: 44}, boxes: [{x: 1, y: 7, width: 29, height: 6}, {x: 30, y: 7, width: 19, height: 6}, {x: 50, y: 7, width: 48, height: 6}]},
  "wiki-workspace-search-pc.png": {crop: {x: 48, y: 5, width: 52, height: 29}, boxes: [{x: 54, y: 16, width: 17, height: 3}], arrows: [{fromX: 84, fromY: 11, toX: 68, toY: 17}]},
  "wiki-workspace-custom-course-pc.png": {crop: {x: 25, y: 18, width: 33, height: 28}, boxes: [{x: 31, y: 28, width: 18, height: 10}], arrows: [{fromX: 25, fromY: 22, toX: 33, toY: 29}]},
  "wiki-settings-pc.png": {crop: {x: 0, y: 0, width: 100, height: 14}, boxes: [{x: 80, y: 1, width: 6, height: 4}, {x: 86, y: 1, width: 6, height: 4}, {x: 92, y: 1, width: 5, height: 4}]},
  "wiki-help-entry-pc.png": {crop: {x: 0, y: 0, width: 100, height: 18}, boxes: [{x: 97, y: 1, width: 2.5, height: 4}], arrows: [{fromX: 88, fromY: 10, toX: 98, toY: 4}]},
  "wiki-curriculum-docs-01-pc.png": {crop: {x: 0, y: 0, width: 100, height: 25}, boxes: [{x: 41, y: 6, width: 57, height: 3}, {x: 41, y: 9, width: 42, height: 3.5}], arrows: [{fromX: 31, fromY: 19, toX: 51, toY: 8}]},
  "wiki-tools-overview-pc.png": {crop: {x: 0, y: 0, width: 33, height: 31}, boxes: [{x: 1, y: 7, width: 11, height: 17}], arrows: [{fromX: 24, fromY: 4, toX: 10, toY: 10}]},
  "wiki-degree-source-pc.png": {crop: {x: 7, y: 4, width: 92, height: 25}, boxes: [{x: 16, y: 19, width: 23, height: 4}], arrows: [{fromX: 58, fromY: 14, toX: 29, toY: 20}]},
  "wiki-ai-assistant-pc.png": {crop: {x: 0, y: 5, width: 100, height: 48}, boxes: [{x: 16, y: 16, width: 78, height: 3}, {x: 49, y: 47, width: 13, height: 4}], arrows: [{fromX: 80, fromY: 26, toX: 56, toY: 48}]},
  "getting-started:wiki-04-plan-import-preview-pc.png": {crop: {x: 15, y: 8, width: 70, height: 80}, boxes: [{x: 28.1, y: 73.4, width: 4.6, height: 3}, {x: 33.2, y: 73.4, width: 5.9, height: 3}]},
  "workspace-validation:wiki-workspace-validation-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 77, y: 11.2, width: 8, height: 3.8}, {x: 62.5, y: 15, width: 21.5, height: 3.4}, {x: 69.2, y: 30.8, width: 19, height: 3.6}, {x: 1.5, y: 88, width: 52, height: 10}], underlines: [{fromX: 62, fromY: 30.2, toX: 74.4, toY: 30.2}]},
  "workspace-validation:wiki-workspace-validation-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 48}, boxes: [{x: 35.3, y: 24.7, width: 52.6, height: 3.3}, {x: 48.8, y: 41.6, width: 40.7, height: 3}], underlines: [{fromX: 10.5, fromY: 41.4, toX: 31, toY: 41.4}]},
  "workspace-custom-courses:wiki-workspace-validation-pc.png": {crop: {x: 40, y: 5, width: 60, height: 62}, boxes: [{x: 61.5, y: 34.1, width: 25.5, height: 10.2}]},
  "workspace-custom-courses:wiki-workspace-validation-mobile.png": {crop: {x: 0, y: 0, width: 100, height: 64}, boxes: [{x: 10.7, y: 47.2, width: 79, height: 13}], arrows: [{fromX: 92, fromY: 43, toX: 82, toY: 48}]},
  "wiki-04-plan-import-preview-pc.png": {crop: {x: 15, y: 8, width: 70, height: 80}, boxes: [{x: 28.1, y: 73.4, width: 4.6, height: 3}, {x: 33.2, y: 73.4, width: 5.9, height: 3}]},
  "wiki-workspace-validation-pc.png": {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 77, y: 11.2, width: 8, height: 3.8}, {x: 62, y: 29, width: 15, height: 3}, {x: 69.2, y: 30.8, width: 19, height: 3.6}, {x: 1.5, y: 88, width: 52, height: 10}]},
};

const GUIDE_EN_IMAGE_FOCUS_BY_INSTANCE: Record<string, GuideFocus> = {
  "getting-started:12": {crop: {x: 0, y: 0, width: 100, height: 40}, boxes: [{x: 2.5, y: 16.1, width: 34, height: 3.2}], arrows: [{fromX: 67, fromY: 12, toX: 20, toY: 17}]},
  "getting-started:13": {crop: {x: 45, y: 25, width: 55, height: 28}, boxes: [{x: 51.5, y: 36.5, width: 1.9, height: 2.6}], arrows: [{fromX: 58, fromY: 32, toX: 52.3, toY: 37.6}]},
  "getting-started:09": {crop: {x: 41, y: 0, width: 57, height: 40}, boxes: [{x: 77, y: 11.2, width: 8, height: 3.8}], arrows: [{fromX: 95, fromY: 6, toX: 84, toY: 11.5}]},
  "getting-started:15": {crop: {x: 41, y: 0, width: 57, height: 40}, boxes: [{x: 69.2, y: 30.8, width: 19, height: 3.6}], arrows: [{fromX: 95, fromY: 25, toX: 89, toY: 31}]},
  "getting-started:10": {crop: {x: 0, y: 0, width: 100, height: 48}, boxes: [{x: 35.3, y: 24.7, width: 52.6, height: 3.3}], arrows: [{fromX: 96, fromY: 20, toX: 86, toY: 24.9}]},
  "getting-started:16": {crop: {x: 0, y: 0, width: 100, height: 48}, boxes: [{x: 48.8, y: 41.6, width: 40.7, height: 3}], underlines: [{fromX: 10.5, fromY: 41.4, toX: 31, toY: 41.4}]},
  "curriculum-map:02": {crop: {x: 0, y: 0, width: 100, height: 43}, boxes: [{x: 61.5, y: 5.5, width: 35, height: 4.1}, {x: 2, y: 29.8, width: 96, height: 9.5}]},
  "curriculum-map:08": {crop: {x: 0, y: 0, width: 100, height: 43}, boxes: [{x: 61.5, y: 5.5, width: 35, height: 4.1}, {x: 2, y: 29.8, width: 96, height: 9.5}]},
};

function GuideImageVisual({guideImage, imagePath, crop, onError, displaySize}: {guideImage: GuideImage; imagePath: string; crop: boolean; onError?: () => void; displaySize?: {width: number; height: number}}) {
  const [dimensions, setDimensions] = useState<{width: number; height: number} | null>(null);
  const markerId = `guide-arrow-${useId().replace(/:/g, "")}`;
  const focus = guideImage.focus ?? GUIDE_IMAGE_FOCUS[guideImage.filename];
  const onErrorRef = useRef(onError);

  useEffect(() => {onErrorRef.current = onError;}, [onError]);

  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    const updateDimensions = () => {
      if (!cancelled && image.naturalWidth && image.naturalHeight) setDimensions({width: image.naturalWidth, height: image.naturalHeight});
    };
    image.onerror = () => {if (!cancelled) onErrorRef.current?.();};
    image.onload = updateDimensions;
    image.src = imagePath;
    if (image.complete) updateDimensions();
    return () => {cancelled = true;};
  }, [imagePath]);

  if (!dimensions) return <img src={imagePath} alt={guideImage.alt ?? guideImage.caption} onError={onError} style={displaySize} className={displaySize ? "mx-auto block max-w-none shrink-0 object-contain" : "mx-auto block h-auto w-auto max-h-[72vh] max-w-full object-contain"} />;

  const view = crop && focus?.crop
    ? {x: dimensions.width * focus.crop.x / 100, y: dimensions.height * focus.crop.y / 100, width: dimensions.width * focus.crop.width / 100, height: dimensions.height * focus.crop.height / 100}
    : {x: 0, y: 0, width: dimensions.width, height: dimensions.height};
  const rect = (box: GuideFocusRect) => ({x: dimensions.width * box.x / 100, y: dimensions.height * box.y / 100, width: dimensions.width * box.width / 100, height: dimensions.height * box.height / 100});

  return (
    <svg aria-hidden="true" focusable="false" viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} preserveAspectRatio="xMidYMid meet" style={{aspectRatio: `${view.width} / ${view.height}`, ...displaySize}} className={displaySize ? "mx-auto block max-w-none shrink-0" : "mx-auto block h-auto w-full max-h-[72vh] max-w-full"}>
      <image href={imagePath} x="0" y="0" width={dimensions.width} height={dimensions.height} preserveAspectRatio="none" />
      {(focus?.boxes ?? []).map((box, index) => {
        const r = rect(box);
        return <rect key={`box-${index}`} {...r} rx="5" fill="#ef4444" fillOpacity="0.055" stroke="#ef4444" strokeWidth="3" vectorEffect="non-scaling-stroke" />;
      })}
      {(focus?.underlines ?? []).map((line, index) => (
        <line key={`underline-${index}`} x1={dimensions.width * line.fromX / 100} y1={dimensions.height * line.fromY / 100} x2={dimensions.width * line.toX / 100} y2={dimensions.height * line.toY / 100} stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      ))}
      {(focus?.arrows ?? []).map((arrow, index) => (
        <line key={`arrow-${index}`} x1={dimensions.width * arrow.fromX / 100} y1={dimensions.height * arrow.fromY / 100} x2={dimensions.width * arrow.toX / 100} y2={dimensions.height * arrow.toY / 100} stroke="#ef4444" strokeWidth="3" vectorEffect="non-scaling-stroke" markerEnd={`url(#${markerId})`} />
      ))}
      <defs>
        <marker id={markerId} markerWidth="11" markerHeight="11" refX="9" refY="5.5" orient="auto" markerUnits="userSpaceOnUse" viewBox="0 0 11 11">
          <path d="M 0 0 L 11 5.5 L 0 11 z" fill="#ef4444" />
        </marker>
      </defs>
    </svg>
  );
}

function GuideLightboxImage({guideImage, imagePath, zoom}: {guideImage: GuideImage; imagePath: string; zoom: number}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [naturalSize, setNaturalSize] = useState<{width: number; height: number} | null>(null);
  const [stageSize, setStageSize] = useState({width: 0, height: 0});

  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    const readSize = () => {
      if (!cancelled && image.naturalWidth && image.naturalHeight) {
        setNaturalSize({width: image.naturalWidth, height: image.naturalHeight});
      }
    };
    image.onload = readSize;
    image.src = imagePath;
    if (image.complete) readSize();
    return () => {cancelled = true;};
  }, [imagePath]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const updateSize = () => setStageSize({width: stage.clientWidth, height: stage.clientHeight});
    updateSize();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateSize);
      return () => window.removeEventListener("resize", updateSize);
    }
    const observer = new ResizeObserver(updateSize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const fitScale = naturalSize && stageSize.width && stageSize.height
    ? Math.min(stageSize.width / naturalSize.width, stageSize.height / naturalSize.height)
    : 0;
  const displaySize = naturalSize && fitScale
    ? {width: naturalSize.width * fitScale * zoom, height: naturalSize.height * fitScale * zoom}
    : null;

  return (
    <div ref={stageRef} className="min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain">
      {displaySize ? (
        <div className="grid min-h-full min-w-full place-items-center" style={{width: Math.max(stageSize.width, displaySize.width), height: Math.max(stageSize.height, displaySize.height)}}>
          <GuideImageVisual guideImage={guideImage} imagePath={imagePath} crop={false} displaySize={displaySize} />
        </div>
      ) : (
        <img src={imagePath} alt={guideImage.alt ?? guideImage.caption} className="mx-auto block max-h-full max-w-full object-contain" />
      )}
    </div>
  );
}

function GuideScreenshot({guideImage, isDark, muted, zh, onOpen}: {guideImage: GuideImage; isDark: boolean; muted: string; zh: boolean; onOpen: () => void}) {
  const [failed, setFailed] = useState(false);
  const imagePath = guideImage.src ?? `/wiki/${guideImage.filename}`;
  const hasFocus = !!(guideImage.focus ?? GUIDE_IMAGE_FOCUS[guideImage.filename]);

  return (
    <figure className={`h-fit w-full max-w-full self-start overflow-hidden rounded-xl border ${isDark ? "border-white/10 bg-black/10" : "border-gray-200 bg-gray-50"}`}>
      <div className={`relative block h-fit w-full max-w-full overflow-hidden p-2 sm:p-3 ${isDark ? "bg-white/[0.025]" : "bg-gray-50"}`}>
        {!failed ? (
          <button type="button" onClick={onOpen} aria-label={zh ? `放大查看：${guideImage.caption}` : `View full size: ${guideImage.caption}`} className="group relative mx-auto block h-fit w-full max-w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500">
            <span className="block h-fit w-full max-w-full">
              <GuideImageVisual guideImage={guideImage} imagePath={imagePath} crop={hasFocus} onError={() => setFailed(true)} />
            </span>
            <span className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white opacity-90 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">{zh ? "点击放大" : "View larger"}</span>
          </button>
        ) : (
          <div className="flex flex-col items-center gap-1 px-3 text-center">
            <span className="text-xs font-semibold text-violet-500">{zh ? `配图 ${guideImage.number} · 待补充` : `Image ${guideImage.number} · to be added`}</span>
            <span className={`text-[11px] ${muted}`}>{zh ? "操作界面截图" : "Interface screenshot"}</span>
          </div>
        )}
      </div>
      <figcaption className={`space-y-1 border-t px-3 py-2 text-xs ${isDark ? "border-white/10" : "border-gray-200"}`}>
        <span className={`block ${muted}`}>{guideImage.number}. {guideImage.caption}</span>
        {failed && <code className={`block break-all text-[10px] ${isDark ? "text-white/35" : "text-gray-400"}`}>{guideImage.src ?? `/wiki/${guideImage.filename}`}</code>}
      </figcaption>
    </figure>
  );
}

export function GuidePage({mobile, active, initialSection, onSectionChange}: Props) {
  const {locale} = useLocale();
  const {theme} = useAppTheme();
  const zh = locale === "zh";
  const isDark = theme === "dark";
  const articles = zh ? GUIDE_ZH : GUIDE_EN_ARTICLES;
  const [tutorialVersion, setTutorialVersion] = useState<"follow" | GuideDevice>("follow");
  const guideDevice: GuideDevice = tutorialVersion === "follow" ? (mobile ? "mobile" : "pc") : tutorialVersion;
  const [selectedId, setSelectedId] = useState<GuideId>((initialSection as GuideId) || "getting-started");
  const [query, setQuery] = useState("");
  const [mobileDirectoryOpen, setMobileDirectoryOpen] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [navigationTarget, setNavigationTarget] = useState<{id: GuideId; sectionIndex: number | null} | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const articleScrollRef = useRef<HTMLElement | null>(null);
  const selected = articles.find((article) => article.id === selectedId) ?? articles[0];
  const viewBlocksCache = new Map<GuideSection, GuideBlock[]>();
  const blocksForView = (section: GuideSection) => {
    const cached = viewBlocksCache.get(section);
    if (cached) return cached;
    const blocks = guideBlocksForView(section, selected.id, guideDevice, zh);
    viewBlocksCache.set(section, blocks);
    return blocks;
  };
  const screenshots = selected.sections.flatMap((section) => blocksForView(section).flatMap((block) => block.type === "image" ? [block.image] : []));
  const screenshotCount = screenshots.length;
  const isLightboxOpen = lightboxIndex !== null;
  const lightboxImage = lightboxIndex === null ? null : screenshots[lightboxIndex] ?? null;
  const categoryGroups = useMemo(() => {
    const groups = new Map<string, GuideArticle[]>();
    for (const article of articles) {
      const current = groups.get(article.category) ?? [];
      current.push(article);
      groups.set(article.category, current);
    }
    return [...groups.entries()];
  }, [articles]);
  const searchHits = useMemo(
    () => findGuideSearchHits(articles, query, guideDevice, zh),
    [articles, query, guideDevice, zh],
  );

  useEffect(() => {
    if (!active) return;
    const wanted = initialSection as GuideId;
    if (articles.some((article) => article.id === wanted)) setSelectedId(wanted);
    else setSelectedId("getting-started");
  }, [active, initialSection, articles]);

  useEffect(() => {
    setExpandedCategories((current) => current.includes(selected.category) ? current : [...current, selected.category]);
  }, [selected.category]);

  useEffect(() => {
    if (!navigationTarget || navigationTarget.id !== selected.id) return;
    const frame = window.requestAnimationFrame(() => {
      if (navigationTarget.sectionIndex === null) {
        articleScrollRef.current?.scrollTo({top: 0, behavior: "smooth"});
      } else {
        articleScrollRef.current?.querySelector<HTMLElement>(`[data-guide-section="${navigationTarget.sectionIndex}"]`)?.scrollIntoView({block: "start", behavior: "smooth"});
      }
      setNavigationTarget(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [navigationTarget, selected.id]);

  const chooseArticle = (id: GuideId, sectionIndex: number | null = null) => {
    setLightboxIndex(null);
    setSelectedId(id);
    setNavigationTarget({id, sectionIndex});
    setMobileDirectoryOpen(false);
    onSectionChange(id);
    window.history.replaceState(null, "", `#guide/${id}`);
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories((current) => current.includes(category)
      ? current.filter((item) => item !== category)
      : [...current, category]);
  };

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxIndex(null);
      if (event.key === "ArrowRight") setLightboxIndex((index) => index === null ? index : (index + 1) % screenshotCount);
      if (event.key === "ArrowLeft") setLightboxIndex((index) => index === null ? index : (index - 1 + screenshotCount) % screenshotCount);
      if (event.key === "+" || event.key === "=") setLightboxZoom((zoom) => Math.min(4, Math.round((zoom + 0.25) * 100) / 100));
      if (event.key === "-") setLightboxZoom((zoom) => Math.max(0.5, Math.round((zoom - 0.25) * 100) / 100));
      if (event.key === "0") setLightboxZoom(1);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isLightboxOpen, screenshotCount]);

  useEffect(() => {
    setLightboxZoom(1);
  }, [lightboxIndex]);

  useEffect(() => {
    if (!mobileDirectoryOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileDirectoryOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileDirectoryOpen]);

  const surface = isDark ? "border-white/10 bg-[#171720] text-white/90" : "border-gray-200 bg-white text-gray-800";
  const muted = isDark ? "text-white/55" : "text-gray-500";
  const selectedCls = isDark ? "bg-white/10 text-white" : "bg-violet-50 text-violet-700";

  const renderMarkedText = (text: string): ReactNode => {
    const term = query.trim();
    if (!term) return text;
    const normalizedText = text.toLocaleLowerCase();
    const normalizedTerm = term.toLocaleLowerCase();
    const parts: ReactNode[] = [];
    let cursor = 0;
    let matchIndex = normalizedText.indexOf(normalizedTerm, cursor);
    while (matchIndex !== -1) {
      if (matchIndex > cursor) parts.push(text.slice(cursor, matchIndex));
      parts.push(<mark key={`guide-match-${matchIndex}`} className={isDark ? "rounded bg-amber-300/30 px-0.5 text-amber-100" : "rounded bg-amber-200 px-0.5 text-amber-950"}>{text.slice(matchIndex, matchIndex + term.length)}</mark>);
      cursor = matchIndex + term.length;
      matchIndex = normalizedText.indexOf(normalizedTerm, cursor);
    }
    if (cursor === 0) return text;
    if (cursor < text.length) parts.push(text.slice(cursor));
    return <>{parts.map((part, index) => <span key={index}>{part}</span>)}</>;
  };

  const renderBlocks = (blocks: GuideBlock[], device: GuideDevice): ReactNode[] => {
    const nodes: ReactNode[] = [];
    let stepNumber = 0;
    let index = 0;
    while (index < blocks.length) {
      const block = blocks[index];
      if (block.type === "step") {
        const start = stepNumber + 1;
        const items: {text: ReactNode; number: number}[] = [];
        while (index < blocks.length && blocks[index].type === "step") {
          const step = blocks[index];
          if (step.type !== "step") break;
          stepNumber += 1;
          items.push({text: renderMarkedText(blockText(step, device)), number: stepNumber});
          index += 1;
        }
        nodes.push(
          <ol key={`steps-${index}`} start={start} className="max-w-4xl list-none space-y-2">
            {items.map((step) => <li key={step.number} className="flex gap-3 text-sm leading-6">
              <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-[11px] font-semibold text-violet-500">{step.number}</span>
              <span className={muted}>{step.text}</span>
            </li>)}
          </ol>,
        );
        continue;
      }
      if (block.type === "paragraph") {
        nodes.push(<p key={`paragraph-${index}`} className={`mb-2 max-w-4xl text-sm leading-7 ${muted}`}>{renderMarkedText(blockText(block, device))}</p>);
      } else if (block.type === "subheading") {
        nodes.push(<h4 key={`subheading-${index}`} className="mb-2 mt-5 text-sm font-semibold">{renderMarkedText(blockText(block, device))}</h4>);
      } else if (block.type === "callout") {
        nodes.push(
          <aside key={`callout-${index}`} className={`my-3 max-w-4xl rounded-lg border-l-4 px-4 py-3 text-sm leading-6 ${isDark ? "border-sky-400 bg-sky-400/10 text-white/75" : "border-sky-500 bg-sky-50 text-slate-700"}`}>
            {block.title && <strong className="mb-1 block">{block.title}</strong>}
            <span>{renderMarkedText(blockText(block, device))}</span>
          </aside>,
        );
      } else if (block.type === "image") {
        const guideImage = block.image;
        nodes.push(
          <div key={`image-${guideImage.number}-${index}`} className="my-4 grid h-fit max-w-5xl grid-cols-1 content-start items-start gap-4">
            <GuideScreenshot guideImage={guideImage} isDark={isDark} muted={muted} zh={zh} onOpen={() => setLightboxIndex(screenshots.indexOf(guideImage))} />
          </div>,
        );
      }
      index += 1;
    }
    return nodes;
  };

  const renderDirectoryContents = () => (
    <>
      <label className={`m-3 flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2.5 ${isDark ? "border-white/10 bg-black/10" : "border-gray-200 bg-gray-50"}`}>
        <span className={muted} aria-hidden="true">⌕</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={zh ? "搜索教程内容或标题" : "Search guide content or titles"}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
        />
        {query && <button type="button" onClick={() => setQuery("")} aria-label={zh ? "清除搜索" : "Clear search"} className={`text-lg leading-none ${muted}`}>×</button>}
      </label>
      {query.trim() ? (
        <div className={`shrink-0 px-4 pb-2 text-xs ${muted}`}>
          {zh ? `找到 ${searchHits.length} 条相关内容` : `${searchHits.length} matching sections`}
        </div>
      ) : null}
      <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3" aria-label={zh ? "指南主题" : "Guide topics"}>
        {query.trim() ? (
          searchHits.length ? searchHits.map((hit) => (
            <button
              key={`${hit.article.id}-${hit.sectionIndex ?? "article"}`}
              type="button"
              onClick={() => chooseArticle(hit.article.id, hit.sectionIndex)}
              className={`mb-1.5 w-full rounded-lg px-3 py-2.5 text-left transition-colors ${selectedId === hit.article.id ? selectedCls : (isDark ? "text-white/75 hover:bg-white/5" : "text-gray-700 hover:bg-gray-50")}`}
            >
              <span className={`block text-[10px] ${muted}`}>{hit.article.category} · {hit.location}</span>
              <span className="mt-0.5 block text-sm font-medium leading-5">{hit.article.title}</span>
              <span className={`mt-1 block line-clamp-3 text-xs leading-5 ${muted}`}>{hit.excerpt}</span>
            </button>
          )) : (
            <p className={`px-3 py-5 text-sm ${muted}`}>{zh ? "没有找到相关内容。可以尝试搜索功能名称、按钮文字或关键词。" : "No matching content. Try a feature name, button label, or keyword."}</p>
          )
        ) : (
          <div className="space-y-1">
            {categoryGroups.map(([category, items]) => {
              const expanded = expandedCategories.includes(category);
              return (
                <section key={category} className={`overflow-hidden rounded-lg ${isDark ? "bg-white/[0.02]" : "bg-gray-50/80"}`}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => toggleCategory(category)}
                    className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold transition-colors ${isDark ? "text-white/80 hover:bg-white/5" : "text-gray-700 hover:bg-gray-100"}`}
                  >
                    <span className={`w-4 text-center text-xs ${muted}`} aria-hidden="true">{expanded ? "⌄" : "›"}</span>
                    <span className="min-w-0 flex-1">{category}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-normal ${isDark ? "bg-white/5 text-white/45" : "bg-white text-gray-400"}`}>{items.length}</span>
                  </button>
                  {expanded && (
                    <div className={`ml-5 border-l py-1 ${isDark ? "border-white/10" : "border-gray-200"}`}>
                      {items.map((article) => (
                        <button
                          key={article.id}
                          type="button"
                          aria-current={selectedId === article.id ? "page" : undefined}
                          onClick={() => chooseArticle(article.id)}
                          className={`mb-0.5 ml-2 block w-[calc(100%-0.5rem)] rounded-md px-2.5 py-2 text-left text-sm leading-5 transition-colors ${selectedId === article.id ? selectedCls : (isDark ? "text-white/60 hover:bg-white/5 hover:text-white/90" : "text-gray-600 hover:bg-white hover:text-gray-900")}`}
                        >{article.title}</button>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </nav>
    </>
  );

  return (
    <main className={`relative flex min-h-0 flex-1 flex-col overflow-hidden ${isDark ? "bg-[#0e0e14]" : "bg-gray-50"}`}>
      <header className={`shrink-0 border-b px-3 py-2 sm:px-7 sm:py-4 ${isDark ? "border-white/10" : "border-gray-200"}`}>
        <div className="mx-auto w-full max-w-7xl">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              {!mobile && <div className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-500">OfCourses · Wiki</div>}
              <h1 className="text-lg font-semibold sm:mt-1 sm:text-xl">{zh ? "使用指南" : "User guide"}</h1>
              <p className={`mt-0.5 hidden text-sm sm:block ${muted}`}>{zh ? "按功能查阅完整操作说明；导航栏教程入口会优先跳到当前页面主题。" : "Browse complete instructions by feature; the navigation tutorial opens the current page topic first."}</p>
            </div>
            {mobile && <span className={`shrink-0 text-[11px] ${muted}`}>{zh ? `当前：${guideDevice === "mobile" ? "手机" : "PC"}` : `Showing ${guideDevice}`}</span>}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 sm:mt-3">
            <span className={`text-xs font-medium ${muted}`}>{zh ? "教程设备" : "Guide device"}</span>
            <div role="group" aria-label={zh ? "切换教程设备版本" : "Choose guide device"} className={`inline-flex rounded-lg border p-1 ${isDark ? "border-white/10 bg-black/10" : "border-gray-200 bg-gray-50"}`}>
              {([
                ["follow", zh ? "跟随设备" : "Follow device"],
                ["pc", zh ? "PC 教程" : "PC guide"],
                ["mobile", zh ? "手机教程" : "Mobile guide"],
              ] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={tutorialVersion === value} onClick={() => setTutorialVersion(value)} className={`rounded-md px-2 py-1 text-[11px] transition-colors sm:px-2.5 sm:py-1.5 sm:text-xs ${tutorialVersion === value ? (isDark ? "bg-white/15 text-white" : "bg-white text-violet-700 shadow-sm") : (isDark ? "text-white/55 hover:text-white/80" : "text-gray-500 hover:text-gray-800")}`}>
                  {label}
                </button>
              ))}
            </div>
            {!mobile && <span className={`text-xs ${muted}`}>{zh ? `当前显示：${guideDevice === "mobile" ? "手机" : "PC"} 教程` : `Showing: ${guideDevice === "mobile" ? "mobile" : "PC"} guide`}</span>}
          </div>
        </div>
      </header>
      <div className={`relative mx-auto flex min-h-0 w-full max-w-7xl flex-1 gap-4 overflow-hidden ${mobile ? "flex-col gap-1 px-2 pb-2 pt-1" : "flex-row p-3 sm:gap-6 sm:p-6"}`}>
        {mobile && (
          <button type="button" onClick={() => setMobileDirectoryOpen(true)} className={`flex min-h-11 shrink-0 items-center gap-3 rounded-lg border px-3 text-left ${surface}`}>
            <span className="text-base text-violet-500" aria-hidden="true">☷</span>
            <span className="min-w-0 flex-1">
              <span className={`block text-[10px] leading-4 ${muted}`}>{zh ? `教程目录 · ${selected.category}` : `Guide contents · ${selected.category}`}</span>
              <span className="block truncate text-xs font-medium">{selected.title}</span>
            </span>
            <span className={muted} aria-hidden="true">⌄</span>
          </button>
        )}
        {!mobile && <aside className={`flex w-72 shrink-0 flex-col overflow-hidden rounded-xl border ${surface}`}>{renderDirectoryContents()}</aside>}
        <article ref={articleScrollRef} key={selected.id} className={`min-h-0 flex-1 overflow-y-auto ${mobile ? "rounded-none border-0 bg-transparent px-2 py-3" : `rounded-xl border p-4 sm:p-7 ${surface}`}`}>
          <div className="mb-2 text-xs font-medium text-violet-500">{selected.category}</div>
          <h2 className="text-xl font-semibold sm:text-2xl">{renderMarkedText(selected.title)}</h2>
          <p className={`mt-2 border-b pb-5 text-sm leading-relaxed ${muted} ${isDark ? "border-white/10" : "border-gray-100"}`}>{renderMarkedText(selected.summary)}</p>
          {guideEntryText(selected.id, guideDevice, zh) && (
            <aside className={`mt-4 max-w-4xl rounded-lg border-l-4 px-4 py-3 text-sm leading-6 ${isDark ? "border-violet-400 bg-violet-400/10 text-white/75" : "border-violet-500 bg-violet-50 text-slate-700"}`}>
              <strong className="mb-1 block text-xs font-semibold">{zh ? "从这里开始" : "Start here"}</strong>
              <span>{guideEntryText(selected.id, guideDevice, zh)}</span>
            </aside>
          )}
          <div className="space-y-7 py-5">
            {selected.sections.map((section, sectionIndex) => (
              <section key={section.heading} data-guide-section={sectionIndex} className="scroll-mt-4">
                <h3 className="mb-2 text-base font-semibold">{renderMarkedText(section.heading)}</h3>
                {renderBlocks(blocksForView(section), guideDevice)}
              </section>
            ))}
          </div>
          {selected.related?.length ? (
            <section className={`border-t pt-4 ${isDark ? "border-white/10" : "border-gray-100"}`}>
              <h3 className="mb-2 text-sm font-semibold">{zh ? "相关主题" : "Related topics"}</h3>
              <div className="flex flex-wrap gap-2">
                {selected.related.map((id) => {
                  const article = articles.find((item) => item.id === id);
                  if (!article) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => chooseArticle(id)}
                      className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${isDark ? "border-white/10 text-white/65 hover:bg-white/10 hover:text-white" : "border-gray-200 text-gray-600 hover:bg-violet-50 hover:text-violet-700"}`}
                    >{article.title}</button>
                  );
                })}
              </div>
            </section>
          ) : null}
        </article>
        {mobile && mobileDirectoryOpen && (
          <div className="absolute inset-0 z-40">
            <button type="button" aria-label={zh ? "关闭教程目录" : "Close guide contents"} onClick={() => setMobileDirectoryOpen(false)} className="absolute inset-0 bg-black/45" />
            <aside role="dialog" aria-modal="true" aria-label={zh ? "教程目录" : "Guide contents"} className={`absolute inset-x-0 bottom-0 top-[6%] flex flex-col overflow-hidden rounded-t-2xl border shadow-2xl ${surface}`}>
              <div className={`flex shrink-0 items-center justify-between border-b px-4 py-3 ${isDark ? "border-white/10" : "border-gray-100"}`}>
                <div>
                  <div className="text-sm font-semibold">{zh ? "教程目录" : "Guide contents"}</div>
                  <div className={`mt-0.5 text-[11px] ${muted}`}>{zh ? "按主题展开，或搜索教程中的具体内容" : "Browse topics or search within the guide"}</div>
                </div>
                <button type="button" onClick={() => setMobileDirectoryOpen(false)} aria-label={zh ? "关闭目录" : "Close contents"} className={`flex h-9 w-9 items-center justify-center rounded-full text-xl ${isDark ? "bg-white/5 text-white/70" : "bg-gray-100 text-gray-600"}`}>×</button>
              </div>
              {renderDirectoryContents()}
            </aside>
          </div>
        )}
      </div>
      {lightboxImage && lightboxIndex !== null && (
        <div className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/90 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label={lightboxImage.caption} onClick={() => setLightboxIndex(null)}>
          <button type="button" onClick={() => setLightboxIndex(null)} aria-label={zh ? "关闭图片" : "Close image"} className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl text-white transition-colors hover:bg-white/20">×</button>
          {screenshots.length > 1 && <button type="button" onClick={(event) => {event.stopPropagation(); setLightboxIndex((index) => index === null ? index : (index - 1 + screenshots.length) % screenshots.length);}} aria-label={zh ? "上一张" : "Previous image"} className="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 sm:left-5">‹</button>}
          <figure className="flex h-full min-h-0 w-full max-w-[1800px] flex-col items-center gap-2" onClick={(event) => event.stopPropagation()}>
            <div className="flex shrink-0 items-center gap-2 rounded-full bg-white/10 p-1 text-white shadow-lg backdrop-blur-sm" aria-label={zh ? "图片缩放" : "Image zoom controls"}>
              <button type="button" onClick={() => setLightboxZoom((zoom) => Math.max(0.5, Math.round((zoom - 0.25) * 100) / 100))} aria-label={zh ? "缩小图片" : "Zoom out"} className="flex h-9 w-9 items-center justify-center rounded-full text-xl hover:bg-white/15">−</button>
              <button type="button" onClick={() => setLightboxZoom(1)} aria-label={zh ? "适合屏幕" : "Fit to screen"} className="min-w-16 rounded-full px-2 py-2 text-xs tabular-nums hover:bg-white/15">{Math.round(lightboxZoom * 100)}%</button>
              <button type="button" onClick={() => setLightboxZoom((zoom) => Math.min(4, Math.round((zoom + 0.25) * 100) / 100))} aria-label={zh ? "放大图片" : "Zoom in"} className="flex h-9 w-9 items-center justify-center rounded-full text-xl hover:bg-white/15">+</button>
              <span className="mx-1 h-5 w-px bg-white/20" aria-hidden="true" />
              <button type="button" onClick={() => setLightboxZoom(1)} className="rounded-full px-3 py-2 text-xs hover:bg-white/15">{zh ? "适合屏幕" : "Fit"}</button>
            </div>
            <GuideLightboxImage guideImage={lightboxImage} imagePath={lightboxImage.src ?? `/wiki/${lightboxImage.filename}`} zoom={lightboxZoom} />
            <figcaption className="shrink-0 pb-1 text-center text-sm text-white/85">{lightboxImage.number} · {lightboxImage.caption}<span className="mt-1 block text-xs text-white/50">{lightboxIndex + 1} / {screenshots.length} · {zh ? "使用 + / − 缩放，0 适合屏幕" : "Use + / − to zoom; 0 fits screen"}</span></figcaption>
          </figure>
          {screenshots.length > 1 && <button type="button" onClick={(event) => {event.stopPropagation(); setLightboxIndex((index) => index === null ? index : (index + 1) % screenshots.length);}} aria-label={zh ? "下一张" : "Next image"} className="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 sm:right-5">›</button>}
        </div>
      )}
    </main>
  );
}
