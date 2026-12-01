import {useEffect, useId, useMemo, useRef, useState, type ReactNode} from "react";
import {useLocale} from "../i18n/LocaleContext";
import {useAppTheme} from "../theme/ThemeContext";

type GuideId = "getting-started" | "site-navigation" | "workspace" | "workspace-data" | "workspace-history" | "workspace-planning" | "workspace-search" | "workspace-validation" | "workspace-custom-courses" | "curriculum" | "curriculum-map" | "tools-overview" | "degree" | "ai-assistant" | "course-reviews" | "accounts" | "settings" | "messages" | "about" | "faq" | "help-system";
type GuideDevice = "pc" | "mobile";
type GuideFocusRect = {x: number; y: number; width: number; height: number};
type GuideFocus = {crop?: GuideFocusRect; boxes?: GuideFocusRect[]; underlines?: {fromX: number; fromY: number; toX: number; toY: number}[]; arrows?: {fromX: number; fromY: number; toX: number; toY: number}[]};
type GuideImage = {number: string; filename: string; caption: string; alt?: string; src?: string; focus?: GuideFocus};
type GuideText = {text: string; deviceText?: Partial<Record<GuideDevice, string>>};
type GuideBlock =
  | ({type: "paragraph" | "step" | "subheading"} & GuideText)
  | ({type: "callout"; title?: string} & GuideText)
  | {type: "image"; image: GuideImage};
type GuideSection = {
  heading: string;
  blocks?: GuideBlock[];
  /** Legacy content shape, retained while existing topics are migrated. */
  paragraphs?: string[];
  steps?: string[];
  images?: GuideImage[];
};
type GuideArticle = {id: GuideId; category: string; title: string; summary: string; sections: GuideSection[]; related?: GuideId[]};

const GUIDE_ZH: GuideArticle[] = [
  {id: "getting-started", category: "快速入门", title: "快速入门：完成第一次课程规划", summary: "从进入工作台开始，选择记录来源，挑选目标学期的课程，检查后保存。每一步都说明入口、操作结果和容易误解的地方。", related: ["workspace", "workspace-data", "curriculum", "curriculum-map", "tools-overview", "degree", "ai-assistant", "course-reviews"], sections: [
    {heading: "这篇教程会带你完成什么", blocks: [
      {type: "paragraph", text: "OfCourses 可以用来查阅课程资料、整理个人课程记录和规划学期课程。本教程会带你从工作台开始，完成一次“选一个学期—加入课程—检查提示—保存记录”的流程。这里保存的是 OfCourses 中的个人规划记录，不会替你提交教务系统的选课申请。正式选课和学分认定仍以学校教务系统、书院正式文件及当期通知为准。"},
      {type: "callout", title: "先确定你要看哪一种教程", text: "本页右上方可以切换“跟随设备 / PC 教程 / 手机教程”。默认跟随网站当前显示的 PC 或手机布局；如果你用手机浏览器的“电脑模式”，请按网站实际显示的布局阅读，也可以手动切换教程版本。"},
    ]},
    {heading: "第一步：先进入工作台", blocks: [
      {type: "step", text: "先进入工作台，再开始读下面的操作。", deviceText: {pc: "在页面顶部主导航中点击“工作台”。如果当前仍在首页，也可以点击首页中央的“工作台”按钮。进入后，你会看到与课程记录和课程目录有关的工作区。", mobile: "点击屏幕底部导航中的“工作台”。进入后，工作台会显示课程目录；底部的“预选”和“历史”用于切换其他工作区。"}},
      {type: "image", image: {number: "01", filename: "wiki-01-home-pc.png", caption: "PC：在首页中央点击“工作台”进入课程规划", alt: "PC 首页中央的工作台入口已用红框标出，箭头指向按钮", focus: {crop: {x: 15, y: 43, width: 70, height: 47}, boxes: [{x: 41, y: 72, width: 8, height: 6}], arrows: [{fromX: 35, fromY: 63, toX: 44, toY: 72}]} }},
      {type: "image", image: {number: "02", filename: "wiki-02-home-mobile.png", caption: "手机：在底部导航点击“工作台”", alt: "手机首页底部导航的工作台入口已用红框标出", focus: {crop: {x: 0, y: 69, width: 100, height: 31}, boxes: [{x: 40, y: 93, width: 19, height: 6}], arrows: [{fromX: 68, fromY: 86, toX: 51, toY: 94}]} }},
      {type: "paragraph", text: "工作台里的“历史记录”是已保存的各学期课程；“预选课程”是正在编辑、还没有保存的课程清单；“课程目录”是用来搜索和查看课程的列表。点击目录里的“+”只会先把课程加入预选课程，确认并保存后才会更新历史记录。", deviceText: {pc: "PC 页面会同时显示三个区域：左侧“历史记录”、中间“预选课程”、右侧“课程目录”。后面的文字会按这个从左到右的顺序指引你。", mobile: "手机页面一次主要显示一个区域：课程目录默认占据主内容区；点底部“预选”打开预选课程，点“历史”查看已保存记录。下面会分别说明每一步需要切换到哪个区域。"}},
      {type: "image", image: {number: "03", filename: "wiki-05-workspace-overview-pc.png", caption: "PC：工作台三栏区域的位置", alt: "工作台左侧历史记录、中间预选课程、右侧课程目录的标题已分别用红框标出", focus: {crop: {x: 0, y: 0, width: 100, height: 43}, boxes: [{x: 1, y: 8, width: 29, height: 6}, {x: 30, y: 8, width: 19, height: 6}, {x: 50, y: 8, width: 48, height: 6}]} }},
      {type: "image", image: {number: "04", filename: "wiki-06-workspace-overview-mobile.png", caption: "手机：从底部标签切换预选课程和历史记录", alt: "手机工作台底部的预选和历史入口已用红框标出", focus: {crop: {x: 0, y: 70, width: 100, height: 30}, boxes: [{x: 16, y: 89.2, width: 18, height: 4.5}, {x: 68.5, y: 89.2, width: 15, height: 4.5}], arrows: [{fromX: 49, fromY: 85, toX: 25, toY: 90.2}]} }},
    ]},
    {heading: "第二步：选择你的课程记录从哪里来", blocks: [
      {type: "paragraph", text: "继续之前，先想一下：工作台里已经有你要用的记录吗？"},
      {type: "callout", title: "已经有 OfCourses 记录", text: "如果你之前从 OfCourses 导出过 JSON 备份，可以先按下一节导入；如果记录保存在账号云端方案里，先登录并在“方案管理”选择对应方案，不需要重复导入 JSON。"},
      {type: "callout", title: "第一次使用，或手头没有备份", text: "跳过导入，直接从“选择目标学期”开始。之后你可以逐门搜索课程加入预选，不需要先准备文件。"},
      {type: "paragraph", text: "JSON（读作“杰森”）是 OfCourses 用来保存课程记录的文件格式。这里所说的 JSON 必须是 OfCourses 导出的备份或网站提供的 OfCourses 示例文件，不能直接导入教务系统导出的选课表。"},
    ]},
    {heading: "有 JSON 备份时：导入并核对记录", blocks: [
      {type: "step", text: "打开工作台的“方案管理”。", deviceText: {pc: "在左侧“历史记录”标题旁点击“方案管理”。弹窗打开后，向下找到“本地备份（JSON 文件）”。", mobile: "先点底部“历史”切到历史记录，再点“方案管理”。弹出的方案管理窗口中，向下找到“本地备份（JSON 文件）”。"}},
      {type: "image", image: {number: "05", filename: "wiki-03-plan-management-pc.png", caption: "PC：工作台历史记录旁的方案管理入口", alt: "PC 工作台中的方案管理按钮已用红框标出", focus: {crop: {x: 0, y: 0, width: 75, height: 85}, boxes: [{x: 7.6, y: 9.5, width: 5.5, height: 3.8}], arrows: [{fromX: 22, fromY: 6, toX: 11, toY: 10}]} }},
      {type: "image", image: {number: "06", filename: "wiki-03-plan-management-mobile.png", caption: "手机：打开方案管理后找到本地 JSON 区域", alt: "手机方案管理窗口中的本地备份区域已用红框标出", focus: {crop: {x: 0, y: 10, width: 100, height: 90}, boxes: [{x: 3, y: 92, width: 47, height: 5}], arrows: [{fromX: 73, fromY: 84, toX: 28, toY: 93}]} }},
      {type: "step", text: "点击“从文件导入”，在电脑或手机弹出的系统文件选择器中找到 OfCourses 导出的 .json 文件并确认。选好后会回到网站，页面会先显示导入预览；这时数据还没有写入工作台。"},
      {type: "step", text: "先核对预览数字：“历史学期数”是文件包含的学期数量，“历史课程数”是记录课程总数，“自定义课程数”是手动添加的课程数。数字明显不对或选错文件时，点击“取消”重新选择。"},
      {type: "image", image: {number: "07", filename: "wiki-04-plan-import-preview-pc.png", caption: "PC：导入预览中的数据统计、合并和覆盖选项", alt: "PC 导入预览中，合并导入和覆盖导入两个按钮分别用红框标出", focus: {crop: {x: 15, y: 8, width: 70, height: 80}, boxes: [{x: 28.1, y: 73.4, width: 4.6, height: 3}, {x: 33.2, y: 73.4, width: 5.9, height: 3}]} }},
      {type: "image", image: {number: "08", filename: "wiki-04-plan-import-preview-mobile.png", caption: "手机：在导入预览底部选择合并或覆盖", alt: "手机导入预览底部的合并导入和覆盖导入按钮分别用红框标出", focus: {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 6.2, y: 92.2, width: 17.7, height: 3.1}, {x: 25.6, y: 92.2, width: 17.5, height: 3.1}]} }},
      {type: "step", text: "想把文件里的记录补进当前浏览器，选择“合并导入”。相同学期的课程会合并并去重；文件里有、本机没有的学期会加入。想完全以文件为准，才选择“覆盖导入”：本机现有的历史记录和自定义课程会被文件内容整体替换。"},
      {type: "callout", title: "不确定时先取消并备份", text: "覆盖导入可能移除文件中没有的旧记录；合并导入则可能把同一学期两边不同的课程都保留下来。拿不准时先取消，在方案管理中点击“导出到文件”保存当前记录，再决定导入方式。"},
      {type: "step", text: "导入完成后，预览关闭，工作台历史记录更新。展开一两个学期，核对学期、课程名称和数量，再继续规划。"},
    ]},
    {heading: "第三步：选择这次要规划的学期", blocks: [
      {type: "step", text: "选择目标学期。", deviceText: {pc: "看中间的“预选课程”区域，点击“您当前选择的是”旁边的学期下拉框，再选择要规划的学期。", mobile: "点底部“预选”打开预选课程区域；如果显示的是课程目录，点页面上的“预选”按钮打开抽屉。在抽屉顶部点击“您当前选择的是”旁边的学期下拉框，再选择要规划的学期。"}},
      {type: "image", image: {number: "09", filename: "wiki-workspace-validation-pc.png", caption: "PC：在预选课程中选择目标学期", alt: "PC 预选课程区域顶部的目标学期下拉框已用红框标出", focus: {crop: {x: 35, y: 0, width: 65, height: 40}, boxes: [{x: 79.5, y: 9.3, width: 12, height: 3.8}], arrows: [{fromX: 96, fromY: 4, toX: 85, toY: 10}]} }},
      {type: "image", image: {number: "10", filename: "wiki-workspace-validation-mobile.png", caption: "手机：预选抽屉顶部的目标学期选择框", alt: "手机预选抽屉顶部的目标学期下拉框已用红框标出", focus: {crop: {x: 0, y: 0, width: 100, height: 25}, boxes: [{x: 31, y: 11.4, width: 19, height: 3.8}], arrows: [{fromX: 68, fromY: 7, toX: 40, toY: 11.8}]} }},
      {type: "paragraph", text: "这里选出的学期叫“目标学期”：之后加入并保存的课程会记到该学期。页面上方的“当前学期”只是网站根据日期显示的时间参考，可能和目标学期不同；例如当前正在上大一，也可以提前规划大二课程。保存前再核对一次目标学期。"},
    ]},
    {heading: "第四步：搜索课程并加入预选", blocks: [
      {type: "step", text: "在课程目录搜索课程名称或课程编号。", deviceText: {pc: "在右侧“课程目录”顶部的搜索框输入课程名称的一部分或课程编号。输入后，下面的课程列表会缩小到匹配结果。", mobile: "在课程目录顶部点“展开搜索与筛选”，输入课程名称或课程编号。选择筛选条件后点“完成”收起面板；收起只隐藏面板，不会清除已选条件。"}},
      {type: "image", image: {number: "11", filename: "wiki-workspace-search-pc.png", caption: "PC：课程目录顶部的搜索框", alt: "PC 课程搜索输入框已用红框标出", focus: {crop: {x: 0, y: 0, width: 100, height: 90}, boxes: [{x: 6, y: 14, width: 36, height: 15}], arrows: [{fromX: 57, fromY: 6, toX: 24, toY: 16}]} }},
      {type: "image", image: {number: "12", filename: "wiki-06-workspace-overview-mobile.png", caption: "手机：展开搜索与筛选的入口", alt: "手机工作台中展开搜索与筛选的按钮已用红框标出", focus: {crop: {x: 0, y: 0, width: 100, height: 50}, boxes: [{x: 2, y: 17, width: 31, height: 4}], arrows: [{fromX: 67, fromY: 14, toX: 19, toY: 18}]} }},
      {type: "paragraph", text: "不确定课程名称时，可以按课程类别或课组、推荐学期、模块等条件筛选。“课组”和“模块”是培养方案里的课程归类；“推荐学期”是课程资料中的参考信息，不保证课程本学期一定开设。筛选条件会叠加，结果为空时先清除不需要的条件。"},
      {type: "step", text: "读课程行后再加入：核对课程名称和编号，查看学分、课组及推荐学期。点击课程行左侧的“+”。加入成功后，“+”会变成已选状态，课程也会出现在预选课程区域；这一步还没有写入历史记录。"},
      {type: "image", image: {number: "13", filename: "wiki-05-workspace-overview-pc.png", caption: "PC：点击课程行左侧的加号加入预选", alt: "PC 课程目录第一行左侧的加号已用红框标出", focus: {crop: {x: 40, y: 23, width: 60, height: 33}, boxes: [{x: 51.7, y: 42.2, width: 1.9, height: 2.5}], arrows: [{fromX: 57, fromY: 38, toX: 52.6, toY: 42.8}]} }},
      {type: "image", image: {number: "14", filename: "wiki-workspace-search-mobile.png", caption: "手机：课程列表左侧的加号", alt: "手机课程列表左侧的加号按钮已用红框和箭头标出", focus: {crop: {x: 0, y: 0, width: 100, height: 58}, boxes: [{x: 2, y: 6, width: 6, height: 6}], arrows: [{fromX: 23, fromY: 3, toX: 6, toY: 8}]} }},
    ]},
    {heading: "第五步：检查提示并保存", blocks: [
      {type: "step", text: "回到预选课程，检查学期、课程数量和总学分。", deviceText: {pc: "在中间的“预选课程”区域逐门核对课程，并查看学分合计和保存提示。", mobile: "点底部“预选”或页面上的预选按钮打开预选抽屉，逐门核对课程，并查看学分合计和保存提示。"}},
      {type: "paragraph", text: "红色“错误”表示网站发现了需要先处理的问题，例如学分、先修或跨学期记录不符合当前检查规则；黄色“提醒”表示有信息需要你进一步核对，例如先修课程或课组选择。先打开提示阅读具体内容，不要只按颜色判断。第一次规划时建议先处理红色错误，再逐条检查黄色提醒。"},
      {type: "image", image: {number: "15", filename: "wiki-workspace-validation-pc.png", caption: "PC：核对预选课程、学分并保存到历史记录", alt: "PC 预选课程区域中的保存到历史记录按钮已用红框标出", focus: {crop: {x: 35, y: 0, width: 65, height: 40}, boxes: [{x: 75.2, y: 27.5, width: 18.5, height: 3.4}], arrows: [{fromX: 95, fromY: 22, toX: 90.5, toY: 27.7}]} }},
      {type: "image", image: {number: "16", filename: "wiki-workspace-validation-mobile.png", caption: "手机：核对课程学分并保存预选记录", alt: "手机预选抽屉中的课程学分下方有细红线标示，保存到历史记录按钮已用红框标出", focus: {crop: {x: 0, y: 0, width: 100, height: 38}, boxes: [{x: 49, y: 31.4, width: 40.5, height: 3.5}], underlines: [{fromX: 10.5, fromY: 31.1, toX: 30.2, toY: 31.1}]} }},
      {type: "step", text: "确认无误后点击“保存到历史记录”。保存成功时，对应学期会出现在历史记录里；预选课程清空。请再打开该学期，确认课程已经保存。"},
      {type: "callout", title: "看到“仍然保存”时", text: "部分红色错误允许你在确认后使用“仍然保存”继续，但这并不表示问题已经解决。先读提示，确认有合理原因并理解记录可能不符合规划规则后再选择；第一次使用建议先修正问题。"},
      {type: "callout", title: "正在修改已保存的学期？", text: "先在历史记录中打开该学期并点击编辑。原课程会载入预选区域；保存会更新原记录，取消修改会丢弃本次尚未保存的改动。看到确认提示时，先看清是保存、取消还是切换学期。"},
    ]},
    {heading: "保存后，记录在哪里？", blocks: [
      {type: "paragraph", text: "未登录时，工作台保存的历史记录通常只在当前浏览器中。换设备、换浏览器、使用无痕窗口或清除网站数据，都可能无法继续看到这些记录。重要数据可在工作台“方案管理”中点击“导出到文件”，保存一份 JSON 备份。"},
      {type: "paragraph", text: "登录后可在“方案管理”使用账号下的云端方案。云端数据需要网络同步；切换设备或方案前先确认页面显示“已同步”，遇到“未同步”、失败或冲突提示时先不要清理本地数据。详情见“本地备份与云端方案”。"},
    ]},
    {heading: "完成第一次规划后，可以继续", blocks: [
      {type: "step", text: "想确认课程属于哪个培养模块：打开“培养方案”，核对年级版本和正式文件，再用“培养方案导图”浏览课程、课组和模块的关系。"},
      {type: "step", text: "想检查学位要求进度：打开“综合工具 → 学位评定”，先选择课程数据来源并核对关联的记录，再看各轨道的进度。评定结果用于规划自查，具体要求要按对应年级版本核对。"},
      {type: "step", text: "想讨论下学期选什么课：打开“综合工具 → AI 推荐助手”，确认已连接的课程记录；提问时写明目标学期、已修或计划课程及学分、时间等限制。是否把个人课程资料附在某次提问中，先看页面里的“提问时附带”设置。"},
      {type: "step", text: "想了解同学的课程体验：打开“综合工具 → 课程评价”，搜索课程或按首字母浏览。热度榜反映互动情况，不是课程质量排名；发布、互动和举报需按页面提示登录。"},
      {type: "paragraph", text: "需要跟着当前页面一步步操作时，点击导航栏“？”打开本页交互引导；需要查询具体按钮或完整规则时，回到使用指南，用左侧主题目录或搜索框打开对应 Wiki。"},
    ]},
  ]},  {id: "site-navigation", category: "开始使用", title: "网站导航与页面入口", summary: "认识首页、培养方案、工作台、综合工具和关于页面，并了解 PC 与手机导航的区别。", related: ["getting-started", "settings", "help-system", "messages"], sections: [
    {heading: "五个主页面分别在哪里", blocks: [
      {type: "paragraph", text: "主导航包含首页、培养方案、工作台、综合工具和关于我们。点击主导航只会切换页面，不会自动把工作台、学位评定或 AI 助手的数据互相导入。", deviceText: {pc: "PC 版中，主导航位于页面顶部。", mobile: "手机版本中，五个主导航入口固定在页面底部。"}},
      {type: "image", image: {number: "01", filename: "wiki-01-home-pc.png", caption: "PC：顶部主导航和账号、设置、教程入口", alt: "PC OfCourses 首页顶部导航栏和右侧全局操作入口"}},
      {type: "image", image: {number: "02", filename: "wiki-02-home-mobile.png", caption: "手机：底部五个主页面导航", alt: "手机 OfCourses 页面底部的首页、培养方案、工作台、综合工具和关于我们导航"}},
    ]},
    {heading: "各主页面的用途", blocks: [
      {type: "paragraph", text: "“首页”用于了解网站和快速进入主要功能；“培养方案”用于查阅按年级区分的正式培养方案资料及课程结构导图；“工作台”用于整理历史课程记录、规划目标学期并查看检查提示；“综合工具”包含学位评定、AI 推荐助手和课程评价；“关于我们”展示网站介绍和反馈说明。"},
      {type: "step", text: "点击对应主导航入口后，网站会切换到该页面，并用颜色或选中状态标记当前位置。浏览器刷新后会恢复最近打开的主页面；综合工具还会尝试恢复最近的子页面。", deviceText: {pc: "请点击顶部导航栏中的页面名称。", mobile: "请点击底部导航栏中的图标和页面名称。"}},
      {type: "paragraph", text: "页面内的局部切换不会改变主导航：例如培养方案中的“导图 / 方案”是同一主页面内的内容区域；综合工具中的“学位评定 / AI 推荐助手 / 课程评价”是综合工具内的三个子页。"},
    ]},
    {heading: "顶部还有哪些全站入口", blocks: [
      {type: "paragraph", text: "信封用于查看网站公告与更新；账号入口用于登录和查看账号资料；主题控件切换浅色或深色；“中 / EN”切换界面语言；设备模式控件选择 PC 或手机布局；“？”打开统一教程入口。", deviceText: {pc: "PC 版中，语言、主题、设备模式和教程入口都在页面顶部导航栏。", mobile: "手机版本中，信封、账号和教程入口在顶部栏；语言、主题和设备模式收在齿轮按钮打开的设置抽屉里。"}},
      {type: "callout", title: "网站消息分为两处", text: "导航信封显示网站公告与版本更新；课程评价页面里的“消息”显示与你的评价、账号有关的个人通知。两者的未读状态和清除方式独立。"},
    ]},
    {heading: "刷新后回到哪一页", blocks: [
      {type: "paragraph", text: "主页面和综合工具子页会在当前浏览器标签页中保留最近位置。整页刷新后，网站通常回到你刷新前所在的主页面；综合工具则恢复最近打开的子页。关闭标签页后新开会话时，浏览器会话记录可能已清除。"},
      {type: "paragraph", text: "页面数据是否保留取决于其保存方式：工作台已保存的记录、自定义课程和显示偏好会保存在浏览器或云端；尚未保存的预选操作、评价草稿和临时弹窗内容不能保证刷新后恢复。刷新前先完成保存或导出。"},
    ]},
  ]},
  {id: "workspace", category: "工作台", title: "工作台：认识页面和历史记录", summary: "先看懂工作台各区域如何配合，再查阅历史学期、卡片状态和记录操作。", related: ["getting-started", "workspace-planning", "workspace-search", "workspace-validation", "workspace-custom-courses", "workspace-data"], sections: [
    {heading: "工作台解决什么问题", blocks: [
      {type: "paragraph", text: "工作台用于按学期整理课程记录、规划下一步课程并检查计划。完整流程是选择目标学期、从课程目录添加课程、在预选区域检查，再保存到历史记录。", deviceText: {pc: "PC 版同时显示三个区域：从左到右依次为历史记录、预选课程、课程目录。", mobile: "手机版本一次主要操作一个区域：课程目录显示在页面主体，预选课程和历史记录从底部标签切换。"}},
      {type: "image", image: {number: "01", filename: "wiki-05-workspace-overview-pc.png", caption: "PC 工作台：历史记录、预选课程和课程目录", alt: "PC 工作台的左侧历史记录、中间预选课程和右侧课程目录三个区域"}},
      {type: "image", image: {number: "02", filename: "wiki-06-workspace-overview-mobile.png", caption: "手机工作台：通过底部标签查看预选课程和历史记录", alt: "手机工作台课程目录，以及底部的预选和历史切换入口"}},
      {type: "subheading", text: "三个区域分别显示什么"},
      {type: "paragraph", text: "“历史记录”显示已经保存的学期课程。你可以查看每学期的课程和学分，也可以编辑或删除这条学期记录。页面无历史数据时，这一区域会显示“暂无历史记录”。"},
      {type: "paragraph", text: "“预选课程”显示当前正在编辑、还没有保存到历史记录的课程。它有一个学期选择框；同一个预选列表只对应当前选择的目标学期。加入的课程、总门数、总学分和检查提示都会在这里显示。"},
      {type: "paragraph", text: "“课程目录”显示网站收录的课程，可搜索课程名称或编号、按条件筛选、查看课程信息，再把课程加入预选。", deviceText: {pc: "PC 版的课程目录在工作台右侧，可独立滚动列表。", mobile: "手机版本中，课程目录占主要内容区；底部“预选”和“历史”用于切换相应区域。"}},
    ]},
    {heading: "看懂历史记录里的学期标签", blocks: [
      {type: "paragraph", text: "历史记录按学期显示。学期顺序结合账号年级和网站显示的当前学期判断，因此“当前学期”与正在计划的“目标学期”是两个概念。当前学期由网站根据日期和可识别的年级自动推算；没有可用账号年级时会使用本机保留值或默认值。"},
      {type: "paragraph", text: "历史卡片上未标注“预选”或“已规划”的，是当前学期及之前的记录；当前学期之后紧接的一个已有课程记录会标注“预选”；再往后的已有记录标注“已规划”。这些标签说明学期在时间顺序中的位置，不代表学校教务系统里的选课状态。"},
      {type: "paragraph", text: "每张历史卡片还会汇总该学期的课程门数和学分。点卡片右上角的“i”可以打开详情，逐门查看课程编号、学分、课组或先修等收录信息；点右上角的铅笔可以进入该学期的编辑状态。"},
      {type: "step", text: "想修改已保存的学期，点击该卡片上的编辑图标。原课程会载入“预选课程”区域，课程目录中的状态也会同步更新。修改完成后使用预选区域的“保存到历史记录”；如果不想保留本次改动，选择“取消修改”。"},
      {type: "step", text: "想删除整学期记录，点击卡片上的“×”，阅读卡片内出现的确认提示，再点“删除”。这个操作会同时删除该学期的课程记录和自定义课程，页面没有撤销按钮；确认前建议先导出 JSON 备份。点“取消”则保留原记录。"},
    ]},
    {heading: "诊断栏：查看跨学期的问题", blocks: [
      {type: "paragraph", text: "当历史记录或当前预选中发现需要核对的学分、先修或课组问题时，历史记录区域下方会出现“诊断”栏。标题旁的红色数字表示错误项数量，黄色或橙色数字表示提醒项数量。展开后可以按学期或问题类别查看具体说明；类别较多时，标题可以点开或收起其中的条目。"},
      {type: "paragraph", text: "诊断项右侧的“×”只会把该提示从当前浏览器的诊断列表中隐藏，不会修改课程记录，也不会解决对应条件。处理课程或学分后，诊断会按最新数据重新计算；隐藏状态会保存在本机浏览器中，页面目前没有单独的“撤销隐藏”按钮，因此建议只在理解提示后再关闭它。"},
      {type: "callout", title: "诊断提示不是官方审核结论", text: "诊断根据网站收录的数据和规则检查课程计划，用来帮助你发现可能遗漏或冲突。培养方案要求、选课资格和正式审核仍要以书院当期文件为准。"},
    ]},
    {heading: "清除全部记录前先备份", blocks: [
      {type: "paragraph", text: "历史记录标题旁的“清除”用于清空全部学期的课程记录和自定义课程，不是只清理当前选中的学期。点击后会出现确认窗口；选“取消”保留数据，选“确定清除”则删除所有学期记录和自定义课程。该操作不可撤销，执行前建议通过“方案管理 → 导出到文件”保存 JSON 备份。"},
    ]},
    {heading: "PC 与手机的布局", blocks: [
      {type: "paragraph", text: "历史记录、预选课程和课程目录分别承担查看已保存数据、暂存本次编辑和查找课程的任务。", deviceText: {pc: "PC 版会同时显示三个区域；历史记录和课程目录可各自滚动。", mobile: "手机版本通过底部“预选”“历史”切换区域，预选课程以抽屉呈现。编辑历史记录中的学期时，工作台会打开预选抽屉。"}},
    ]},
    {heading: "继续阅读", blocks: [
      {type: "paragraph", text: "要完成一次新规划，请读“选择目标学期并保存课程”；要找课，读“搜索、筛选与课程推荐”；遇到红色错误或黄色提醒，读“学分、先修与诊断提示”；要添加培养方案外的课程，读“自定义课程”；要换设备或管理云端方案，读“本地备份与云端方案”。"},
    ]},
  ]},
  {id: "workspace-planning", category: "工作台", title: "选择目标学期并保存课程", summary: "为一个学期加入课程、编辑已保存记录、清空未保存内容并完成保存。", related: ["workspace", "workspace-search", "workspace-validation", "workspace-data"], sections: [
    {heading: "选择目标学期", blocks: [
      {type: "paragraph", text: "“目标学期”是当前预选区域正在编辑的学期。你加入课程后，它们会归入这里；点击“保存到历史记录”后也会保存到这里。页面上方的“当前学期”由系统根据日期和年级显示，主要用于判断时间，不能代替预选区域的学期选择。"},
      {type: "step", text: "打开工作台，在“预选课程”区域找到“您当前选择的是”旁边的下拉框。点击下拉框，从列表中选择准备规划的学期。确认选择框显示的是正确学期，再开始加入课程。"},
      {type: "step", text: "打开预选区域顶部的学期下拉框，选择这次要规划的目标学期。", deviceText: {pc: "PC 版的学期下拉框位于中间的预选课程区域顶部。", mobile: "手机版本中先点底部“预选”或页面上的预选按钮打开抽屉，再点抽屉顶部的学期下拉框。"}},
      {type: "callout", title: "当前学期和目标学期可以不同", text: "例如页面显示当前处于大一·春季，你仍可以在预选区域选择大一·夏季或大二·秋季规划课程。保存前再次检查目标学期，避免把课程记入错误的学期。"},
    ]},
    {heading: "把课程加入预选列表", blocks: [
      {type: "step", text: "在课程目录中搜索或筛选目标课程。先核对课程名称和编号，再点击课程行左侧的“+”。按钮会变成勾选状态，课程会出现在预选区域；这一步只修改当前预选列表，尚未写入历史记录。"},
      {type: "step", text: "继续添加其他课程。预选区域会显示目标学期、当前课程清单、课程门数和总学分。若你切换课程目录中的筛选或搜索，已加入的课程仍留在预选列表中。"},
      {type: "step", text: "加入后发现选错课程，可以再次点击课程目录里的勾选按钮，或在预选区域点课程旁的移除操作。课程会从当前预选列表中消失，课程目录中的按钮也会恢复为“+”。"},
      {type: "callout", title: "课程已经在另一学期的历史记录里", text: "目录会用特殊的勾选状态标出历史中已出现的课程。点击时页面会说明它记录在哪个学期，并询问是否仍要选课。只有你确认确有需要时才继续；重复记录之后还会出现在错误提示中。"},
    ]},
    {heading: "保存新规划", blocks: [
      {type: "step", text: "课程加入完成后，回到预选区域，核对目标学期、每门课程和总学分。需要了解检查提示时，先读“学分、先修与诊断提示”。"},
      {type: "step", text: "点击“保存到历史记录”。如果普通保存成功，课程会出现在历史记录中对应的学期卡片里；预选课程列表会清空。页面会在有可规划学期时自动切换到下一学期，否则学期选择框会回到未选择状态。"},
      {type: "step", text: "回到“历史记录”核对保存结果：卡片上的学期应与刚才的目标学期一致，课程门数和学分应符合预期。若没有看到记录，先确认是否仍停留在编辑状态或遇到保存检查提示。"},
    ]},
    {heading: "编辑已经保存的学期", blocks: [
      {type: "step", text: "在历史记录卡片上点击铅笔图标。该学期已保存的课程会加载到预选区域，页面会标明正在编辑的学期。你可以新增课程，也可以移除原有课程。"},
      {type: "paragraph", text: "编辑时移除原课程只是暂时标记为删除：历史卡片里的原记录要等你保存后才会更新。目录中，原有课程会显示可恢复状态；点回“+”即可恢复。保存后，新增和移除会一起写入原学期。"},
      {type: "step", text: "确认修改后，使用“保存到历史记录”保存变更。若不打算保留本次修改，点击“取消修改”，然后在确认框中选择“确定取消”；这会丢弃本次未保存改动并退出编辑。"},
      {type: "paragraph", text: "正在编辑一个学期时，如果改点另一个历史学期的编辑按钮，而当前内容已有未保存改动，页面会先询问如何处理。阅读来源学期和目标学期名称，再选择保存当前改动、放弃改动或取消切换。"},
    ]},
    {heading: "清空当前预选与清除全部历史", blocks: [
      {type: "paragraph", text: "预选区域底部的“清空”只处理当前未保存的预选课程；点击后确认清空，历史记录不会随之删除。如果正在编辑已保存的学期，该按钮会显示为“取消修改”，确认后丢弃本次编辑。"},
      {type: "paragraph", text: "历史记录标题旁的“清除”作用范围更大：确认后会删除所有学期的课程记录和自定义课程，而且不可撤销。执行前先在“方案管理”中导出 JSON 备份。单独删除某一学期则使用该学期卡片上的“×”，确认前核对学期名称。"},
    ]},
  ]},
  {id: "workspace-search", category: "工作台", title: "搜索、筛选与课程推荐", summary: "用课程名、编号或筛选条件缩小目录范围，并理解推荐排序何时生效。", related: ["workspace", "workspace-planning", "curriculum-map"], sections: [
    {heading: "先确认你正在查看课程目录", blocks: [
      {type: "paragraph", text: "搜索和筛选只改变课程目录当前显示的课程，不会删除历史记录或预选课程。", deviceText: {pc: "PC 版中课程目录位于工作台右侧，搜索框和筛选控件在列表上方。", mobile: "手机版本中课程目录占据主要区域；点“展开搜索与筛选”打开筛选面板。"}},
      {type: "image", image: {number: "01", filename: "wiki-workspace-search-pc.png", caption: "PC：工作台课程目录的搜索、筛选和推荐入口", alt: "PC 工作台课程目录搜索框与筛选控件区域"}},
      {type: "image", image: {number: "02", filename: "wiki-workspace-search-mobile.png", caption: "手机：展开搜索与筛选并查看生效条件", alt: "手机工作台课程目录以及搜索筛选入口"}},
    ]},
    {heading: "用搜索框查找课程", blocks: [
      {type: "step", text: "点击课程目录上方的搜索框，输入课程名称的一部分或课程编号。列表会立即只保留匹配项；如果没有结果，删去部分关键词或清空搜索框再试。"},
      {type: "paragraph", text: "搜索会匹配课程编号、本站课程名称，以及当前语言对应的课程名称。比如可以先输入课程编号的一部分来定位课程，再打开课程详情核对完整信息。"},
      {type: "step", text: "需要查找新收录课程时，可搜索“新开”或“新开课”；需要查找第二外国语系列时，可以搜索“二外”或具体语种名称。搜索别名用于快速定位一组课程，仍要逐项查看结果名称和课程编号。"},
      {type: "callout", title: "搜索结果为空", text: "检查是否仍有上次留下的筛选条件；搜索与筛选会同时生效。先清空搜索词，再把筛选恢复为“全部”，可判断是课程本身未收录还是条件过窄。"},
    ]},
    {heading: "组合筛选条件", blocks: [
      {type: "paragraph", text: "筛选条件用于逐步缩小课程目录。已选条件会同时生效：课程必须符合搜索词和每个已选筛选条件，才会出现在结果中。页面显示的课程数量是当前条件下的结果数，不是网站收录课程总数。"},
      {type: "step", text: "按课程组或类别筛选时，可以选择具体课组，也可以选择 I、II、III 类课程范围。这个条件关注课程在培养方案中的归类；课程行上的“课程属性”（例如必修、限选）是另一类信息，当前工作台没有单独的课程属性筛选器。"},
      {type: "step", text: "按推荐学期筛选，可以只看本站资料标注为某学期的课程。这里的“推荐学期”是目录中的参考数据，不保证课程当学期实际开设。"},
      {type: "step", text: "按模块筛选时，先选择一个模块；需要继续按 A 组或 B 组缩小范围时，再选择对应课组。没有先选模块时，A/B 选项不可用。若选“无模块”或类似选项，结果会显示未归属模块的课程。"},
      {type: "step", text: "选择筛选条件后，课程目录会按所有已选条件共同缩小结果。", deviceText: {pc: "PC 版直接在课程目录上方选择筛选控件；再次选择“未启用”可取消对应条件。", mobile: "手机版本在筛选面板逐项选择，再点“完成”收起面板。收起不会清除条件；无结果时重新打开面板，清除不需要的条件。"}},
    ]},
    {heading: "理解推荐开关", blocks: [
      {type: "paragraph", text: "“推荐”开关开启时，工作台会根据你保存的课程记录、当前目标学期和本站课程关系调整目录顺序，帮助你优先浏览可能相关的课程。推荐是排序建议，不代表课程一定适合你，也不代表你满足该课程的先修或选课资格。"},
      {type: "paragraph", text: "只要搜索框有内容，或课程组/类别、推荐学期、模块中至少一个条件生效，目录就优先按你的筛选结果显示，不再使用默认推荐排序。清除搜索和筛选后，推荐排序才会重新生效。编辑某个已保存学期时，该学期原有课程会按记录顺序置顶，便于检查和恢复。"},
      {type: "callout", title: "推荐顺序会变化", text: "推荐顺序会受到已保存课程、选定学期及当前年级课程数据影响。不要把名次理解为课程质量排名；课程详情、培养方案和当期通知仍需分别核对。"},
    ]},
    {heading: "读课程行并加入预选", blocks: [
      {type: "paragraph", text: "课程行通常显示课程名称、课程编号、学分、推荐学期、课组/模块和课程属性等信息。课程编号用于识别课程；同名课程也应核对编号。点击名称或详情入口可查看本站收录的简介、先修、互斥等信息。"},
      {type: "step", text: "核对课程名称和编号后，点击课程行左侧的“+”。按钮变为勾选状态，表示这门课已加入当前预选列表；如需取消，点击勾选按钮或在预选区域移除。"},
      {type: "paragraph", text: "过滤课程目录不会影响已加入的预选课程。切换到其他页面或刷新前，先确认当前预选内容是否已保存；预选课程与已保存的历史记录状态不同。"},
    ]},
  ]},
  {id: "workspace-validation", category: "工作台", title: "学分、先修与诊断提示", summary: "区分阻止普通保存的错误、仍需核对的提醒，以及跨学期诊断项。", related: ["workspace", "workspace-planning", "curriculum", "degree"], sections: [
    {heading: "保存前先读提示", blocks: [
      {type: "paragraph", text: "工作台会根据当前年级课程数据和已保存记录检查预选内容。预选区域的提示关注当前目标学期；历史记录区域的“诊断”关注已经保存的多个学期。检查结果用于帮助你发现可能的问题，不是教务系统的选课审核或书院的毕业审核。"},
      {type: "image", image: {number: "01", filename: "wiki-workspace-validation-pc.png", caption: "PC：预选课程、学分统计与先修提醒", alt: "PC 工作台中的目标学期、概率论与数理统计、学分下划线、保存按钮和先修诊断已标出", focus: {crop: {x: 0, y: 0, width: 100, height: 100}, boxes: [{x: 79.5, y: 9.3, width: 12, height: 3.8}, {x: 65.8, y: 13.4, width: 27, height: 3.1}, {x: 75.2, y: 27.5, width: 18.5, height: 3.4}, {x: 1.5, y: 82, width: 52, height: 13}], underlines: [{fromX: 66.8, fromY: 27.1, toX: 75.2, toY: 27.1}]} }},
      {type: "image", image: {number: "02", filename: "wiki-workspace-validation-mobile.png", caption: "手机：预选抽屉中的课程和学分统计", alt: "手机预选抽屉中的课程与保存按钮已框出，学分统计用细线标示", focus: {crop: {x: 0, y: 0, width: 100, height: 38}, boxes: [{x: 31, y: 11.4, width: 19, height: 3.8}, {x: 10, y: 16.7, width: 82, height: 3.3}, {x: 49, y: 31.4, width: 40.5, height: 3.5}], underlines: [{fromX: 10.5, fromY: 31.1, toX: 30.2, toY: 31.1}]} }},
    ]},
    {heading: "红色错误和黄色提醒有什么区别", blocks: [
      {type: "paragraph", text: "红色“错误”表示当前数据触发了需要认真处理的检查项，通常会阻止普通保存。可能涉及学分下限、课程重复记录或某些强制条件。先读完错误文本，再调整目标学期、课程或记录。"},
      {type: "paragraph", text: "黄色或橙色“提醒”表示网站建议你再核对课程条件，例如先修课程、互斥关系或课组选择。提醒通常不会阻止普通保存，但不代表可以忽略；请结合课程详情和培养方案判断。"},
      {type: "step", text: "点击或展开对应提示，读清楚它指出的课程、学期和条件。只看颜色无法知道问题来源；修改后再看提示是否消失或内容是否变化。"},
      {type: "step", text: "如果红色错误仍存在且你确有特殊原因要保留当前安排，可以使用页面提供的“仍然保存”，再次核对确认窗口中的问题后决定是否继续。该选项会绕过工作台的阻止提示，不会替你向学校申请例外，也不能修复课程数据。"},
      {type: "callout", title: "当前学分检查值来自网站规则", text: "代码中的工作台检查目前按年级计算学期学分上限：大一 23 学分、大二 27 学分、大三及大四 30 学分；普通春秋学期最低 6 学分，夏季和开学前学期最低 0 学分。这些数值是工作台的检查阈值，是否符合你的实际培养要求请核对当年正式文件。"},
    ]},
    {heading: "历史记录诊断栏", blocks: [
      {type: "paragraph", text: "历史记录区域下方出现诊断栏时，标题上的数字表示当前发现的错误或提醒数量。展开后可以查看涉及的学期与具体说明；同一项问题可能关联多门课程或多个学期。"},
      {type: "step", text: "按诊断指出的学期回到历史卡片，点击编辑，把课程载入预选区域；修正课程或学分后保存，再回到诊断栏确认结果。涉及官方培养要求时，打开相应年级的培养方案文件核对。"},
      {type: "paragraph", text: "诊断项旁的“×”只会在当前浏览器隐藏该条提示，并把隐藏状态保存在本机；它不会删除课程、改变学分或解决问题。隐藏状态目前没有单独的恢复入口。只有确认自己已经理解提示、且不想继续看到它时再关闭。"},
    ]},
    {heading: "几类容易混淆的课程关系", blocks: [
      {type: "paragraph", text: "先修关系表示网站资料中记录了需要先完成或需要留意的前置课程；互斥关系表示课程之间可能存在替代或不可重复计算等关系；多选一课组表示若干课程中只需或最多选取一定数量。工作台会依据当前数据提醒，但复杂规则仍应回到培养方案正文和课程详情查看。"},
      {type: "paragraph", text: "“推荐学期”表示课程数据里的参考学期；它与“实际开课学期”及个人正在规划的“目标学期”不是同一个概念。看到推荐或警告时，应分别检查课程详情、目标学期和学校当期通知。"},
    ]},
  ]},
  {id: "workspace-custom-courses", category: "工作台", title: "添加自定义课程", summary: "为课程目录未收录的学习内容添加名称、学分与属性，并理解它如何计入记录。", related: ["workspace", "workspace-planning", "workspace-data", "degree"], sections: [
    {heading: "什么时候使用自定义课程", blocks: [
      {type: "paragraph", text: "课程目录没有你需要记录的课程时，可以在工作台“预选课程”区域底部的“自定义课程”栏手动添加。自定义课程主要用于个人规划、统计和备份；它不会自动变成课程目录中的正式课程，也不会自动获得课程编号、课组关系或先修数据。"},
      {type: "image", image: {number: "01", filename: "wiki-workspace-validation-pc.png", caption: "PC：在预选课程栏找到自定义课程表单", alt: "PC 工作台完整区域中，预选课程栏下方的自定义课程表单已用红框标出", focus: {crop: {x: 40, y: 5, width: 60, height: 62}, boxes: [{x: 66.5, y: 32.5, width: 25.5, height: 8.7}]} }},
      {type: "image", image: {number: "02", filename: "wiki-workspace-validation-mobile.png", caption: "手机：打开预选抽屉后找到自定义课程表单", alt: "手机预选抽屉中，学期课程下方的自定义课程表单已用红框标出", focus: {crop: {x: 0, y: 0, width: 100, height: 62}, boxes: [{x: 8, y: 39, width: 84, height: 19}], arrows: [{fromX: 73, fromY: 31, toX: 48, toY: 41}]} }},
    ]},
    {heading: "填写课程并添加", blocks: [
      {type: "step", text: "先在预选区域选择目标学期。自定义课程会归属于这个学期；添加之前确认学期选择框显示正确。"},
      {type: "step", text: "在课程名称框填写课程名称，在学分框填写学分，然后从“课程属性”中选择合适类型。可选项包括无、通识艺术/社科/人文/科学、SRT、思政限选、重修和其他。没有对应类别时选“无”或“其他”，不要为了让统计匹配而猜填。"},
      {type: "step", text: "点击“添加”。课程会立刻出现在该学期的自定义课程列表中，并参与预选学分统计；它不是等按“保存到历史记录”后才首次存入浏览器。若该学期是新规划，仍需完成工作台的学期保存步骤，才能在历史记录中查看整学期规划。"},
      {type: "step", text: "需要删除自定义课程时，点击课程行末尾的“×”。删除会立即从当前浏览器的自定义课程数据中移除；如果账号云端同步已启用，后续也会同步到当前云端方案。"},
    ]},
    {heading: "课程属性和统计", blocks: [
      {type: "paragraph", text: "选择通识属性或 SRT 后，工作台底部会按属性累计显示自定义课程学分。该统计遍历所有学期的自定义课程；它只统计你手动添加并正确标注的课程，不会自动识别课程目录中已有课程的类别，也不等同于学校最终认定的通识或 SRT 学分。"},
      {type: "callout", title: "思政限选的学分", text: "选择“思政限选”时，学分框会固定为 1 学分并变为不可编辑，添加后按 1 学分记录。"},
      {type: "paragraph", text: "网站会检查自定义课程名称是否与其他学期已有的自定义课程重复；检查时会忽略空格、括号差异和英文大小写。遇到同名提示时，先回看所有学期中已有的自定义课程，避免把同一门课重复计入。"},
      {type: "paragraph", text: "自定义课程可能计入学分总数和导入导出，但它没有目录课程的课程编号及全部关系数据。学位评定、课程推荐和先修检查对它的识别范围可能不同；出现差异时，查看对应工具的数据说明并以正式认定为准。"},
    ]},
  ]},
  {id: "workspace-data", category: "账号与数据", title: "本地备份与云端方案", summary: "分清浏览器中的本地记录、JSON 文件备份和账号云端方案，并按步骤切换或恢复。", related: ["accounts", "workspace", "workspace-planning", "faq"], sections: [
    {heading: "三种保存位置分别是什么", blocks: [
      {type: "paragraph", text: "工作台记录在未登录时保存在当前浏览器的网站数据中。JSON 文件是你主动下载到设备的备份，可复制到其他设备。云端方案保存在登录账号下，通过网络同步。三者用途不同：浏览器数据便于当前设备继续编辑，JSON 便于手动备份和搬移，云端方案便于同一账号跨设备继续使用。"},
      {type: "paragraph", text: "切换浏览器、换设备、使用无痕窗口或清理浏览器网站数据，都可能使本机记录无法继续读取。重要记录建议保留 JSON 备份；登录云端后，也要确认方案名称和同步状态正确。"},
    ]},
    {heading: "导出与导入 JSON", blocks: [
      {type: "step", text: "在工作台“历史记录”区域打开“方案管理”，在“本地备份（JSON 文件）”中点击“导出到文件”。浏览器会下载一个 .json 文件，内容包含各学期历史记录和自定义课程。请把文件保存到你能找到的位置；它不会自动上传到云端。"},
      {type: "step", text: "在需要恢复的浏览器打开同一位置，点“从文件导入”，选择 OfCourses JSON 文件。确认导入预览中的学期数、课程数和自定义课程数符合预期，再选择合并或覆盖。取消预览不会改动现有记录。"},
      {type: "paragraph", text: "合并按学期合并历史课程并去重，自定义课程按内部编号合并，同编号以导入文件中的条目为准；覆盖则用文件中的历史记录和自定义课程完全替换当前两类数据。覆盖前请先导出当前记录。"},
    ]},
    {heading: "登录后使用云端方案", blocks: [
      {type: "step", text: "点击导航栏“登录 / 注册”，使用清华学生邮箱登录。登录后回到工作台，点“方案管理”查看“云端方案”区域和“当前归属”状态。"},
      {type: "image", image: {number: "01", filename: "wiki-cloud-schemes-pc.png", caption: "PC：方案管理中的当前归属、云端方案和 JSON 备份入口", alt: "PC 工作台的方案管理窗口，显示当前账号归属、云端方案列表和本地 JSON 备份入口"}},
      {type: "image", image: {number: "02", filename: "wiki-cloud-schemes-mobile.png", caption: "手机：方案管理中的当前归属和云端方案列表", alt: "手机工作台的方案管理抽屉，显示当前账号方案、云端方案名称和新建空白方案入口"}},
      {type: "paragraph", text: "如果账号里还没有云端方案，登录流程会把当前浏览器的工作台记录保存为第一套云端方案。如果账号已有多套方案，页面会让你选择要继续使用的云端方案，或先继续使用本机内容；选择前先辨认方案名称。"},
      {type: "step", text: "想另建一套空白计划，在方案名称框输入名称并点“新建空白方案”。新方案创建后会成为当前方案，工作台会切换到新方案的数据。要复制已有方案，点击该方案行的复制图标；复制会建立一份新方案，但继续停留在当前方案。"},
      {type: "step", text: "点击其他方案名称可以切换。页面会先处理当前本机数据，再载入目标方案；切换后确认工作台历史记录和“当前归属”显示的是目标方案。可通过铅笔图标重命名，或通过“×”删除方案。删除云端方案前会再次确认，删除后无法恢复。"},
    ]},
    {heading: "理解云端同步状态", blocks: [
      {type: "paragraph", text: "“自动同步已开启”表示当前方案正在使用云端同步；“云同步中…”表示正在上传或保存；“已同步”会附带最近同步时间；“发现冲突”表示本机和云端都发生了变更，需要按弹窗选择保留哪一份；“同步失败，将重试”表示当前上传失败，页面会尝试重试。"},
      {type: "step", text: "编辑工作台后，先等待方案管理中的同步状态更新为“已同步”。网络中断时不要立即清理浏览器数据，也不要同时在多个设备上继续改同一方案；先保留本地，再恢复网络或导出 JSON 备份。"},
      {type: "paragraph", text: "发生冲突时，仔细阅读弹窗显示的本地与云端更新时间和方案名，再选择页面提供的保留本地或使用云端操作。选择前若不确定，先关闭弹窗并从当前设备导出 JSON，避免失去可回退副本。"},
      {type: "callout", title: "登录与同步不是同一件事", text: "登录只表示账号已验证；还要确认方案管理中的当前方案和同步状态。未选择云端方案时，本地内容不一定已经上传。"},
    ]},
  ]},
  {id: "accounts", category: "账号与数据", title: "注册、登录与账号资料", summary: "完成清华邮箱验证，管理昵称与年级，并了解退出登录后本地数据的状态。", related: ["workspace-data", "settings", "course-reviews", "curriculum"], sections: [
    {heading: "哪些功能需要登录", blocks: [
      {type: "paragraph", text: "浏览工作台和培养方案不要求登录，课程记录可以先保存在当前浏览器。登录用于关联账号云端方案、跨设备同步，以及使用页面标明需要账号的功能，例如发布课程评价。登录后依然要检查当前方案与同步状态。"},
      {type: "image", image: {number: "01", filename: "wiki-account-entry-pc.png", caption: "PC：登录窗口中的登录和注册入口", alt: "PC 登录窗口中的登录与注册标签已用红框标出"}},
      {type: "image", image: {number: "02", filename: "wiki-account-entry-mobile.png", caption: "手机：登录窗口中的登录和注册入口", alt: "手机登录窗口中的登录与注册标签已用红框标出"}},
    ]},
    {heading: "注册新账号", blocks: [
      {type: "step", text: "点击导航栏“登录 / 注册”，切换到“注册”。输入清华邮箱前缀；页面会自动拼接 @mails.tsinghua.edu.cn。也可以粘贴完整清华邮箱，页面会提取 @ 前的部分。"},
      {type: "step", text: "点击“获取验证码”后，完成页面显示的算术人机验证，再点“确认发送”。验证码会发送到页面显示的邮箱；收不到时先检查地址是否正确、邮件是否被过滤，并遵守页面的重发倒计时。"},
      {type: "step", text: "填写邮箱收到的验证码并点击“验证”。验证通过后，按页面提示设置密码和昵称；两次密码需一致。完成后账号登录状态会显示在导航栏。"},
      {type: "paragraph", text: "验证码错误、过期或发送频率受限时，按错误提示重新获取或等待后重试。若页面提示邮件服务暂不可用或网络异常，稍后再试；重复提交不会绕过服务端限制。"},
    ]},
    {heading: "登录、退出和找回密码", blocks: [
      {type: "paragraph", text: "已有账号时，在“登录”页输入邮箱前缀和密码。忘记密码时，从登录页选择“忘记密码”，按邮箱验证码验证后设置新密码；重置成功后会重新登录。"},
      {type: "step", text: "退出登录前，如正在编辑计划，先确认本机内容已经保存，并在方案管理中确认云端同步完成或导出 JSON。然后打开账号菜单，点击“退出登录”。"},
      {type: "paragraph", text: "退出登录会清除当前浏览器中的账号登录状态和当前云端方案选择，但不会主动清空工作台本地记录。重新登录时，网站会根据账号下的方案和本机记录提示选择后续使用方式。"},
    ]},
    {heading: "修改昵称和年级", blocks: [
      {type: "step", text: "登录后点击导航栏昵称，打开账号菜单。可以修改昵称；页面限制昵称最多 10 个字符，超出时不能保存。账号邮箱仅用于登录验证，不会在该菜单中公开展示。"},
      {type: "step", text: "在“年级”区域可选择自动识别，或选择页面列出的年级。自动识别会依据账号邮箱前缀中可识别的班级信息；手动切换年级前会询问确认，确认后页面刷新以载入对应培养方案和课程数据。"},
      {type: "callout", title: "年级会影响哪些页面", text: "年级选择会影响培养方案文件、工作台课程目录和使用该年级数据的学位评定。切换后应检查资料标题中的年份；若与你的入学年不符，回到账号菜单核对设置。"},
    ]},
  ]},
  {id: "settings", category: "设置与显示", title: "语言、主题与设备模式", summary: "调整中英文、浅色/深色和 PC/手机页面布局，并理解偏好如何保存。", related: ["accounts", "help-system", "faq"], sections: [
    {heading: "设置入口在哪里", blocks: [
      {type: "paragraph", text: "语言、主题和页面设备模式是分别保存的浏览器偏好；更换外观后，页面会立即切换到对应版本。", deviceText: {pc: "PC 版的语言、主题和设备模式控件在顶部导航栏。", mobile: "手机版本的语言、主题和设备模式位于顶部齿轮打开的设置抽屉；教程入口仍在顶部栏。"}},
      {type: "image", image: {number: "01", filename: "wiki-settings-pc.png", caption: "PC：导航栏语言、主题和设备模式控件", alt: "PC 导航栏的中英文、浅色深色和手机模式入口"}},
      {type: "image", image: {number: "02", filename: "wiki-settings-mobile.png", caption: "手机：打开设置抽屉查看显示偏好", alt: "手机顶部导航打开后的显示设置抽屉"}},
    ]},
    {heading: "切换语言和页面主题", blocks: [
      {type: "step", text: "点击“中 / EN”语言开关任意位置，即可在中文与英文之间切换。切换后，大部分页面标签和导航文字会立即更新；课程原始名称及官方文件内容仍可能保留原文。"},
      {type: "step", text: "点击显示当前主题的按钮，在浅色和深色之间切换。按钮表达当前页面外观，点击后会切换到另一主题。"},
      {type: "paragraph", text: "语言和主题偏好保存在当前浏览器的本地存储中。刷新页面后会继续使用上次选择；换浏览器、使用无痕窗口或清除网站数据后，可能恢复默认值。"},
    ]},
    {heading: "选择 PC 或手机页面模式", blocks: [
      {type: "paragraph", text: "“设备模式”决定网站采用哪套页面布局。PC 模式在宽屏上展示桌面布局；手机模式使用为触屏和窄屏设计的导航、抽屉和页面区域。手机浏览器的“电脑模式”仍可能被识别为手机设备，但设备识别与页面模式是两个不同状态。"},
      {type: "step", text: "首次打开时，如果网站检测到当前设备类型和已保存页面模式不一致，可能显示设备模式建议弹窗。阅读两种选择的说明，点击建议模式或保留当前模式；必须选择其中一项或关闭弹窗后才能继续使用页面。"},
      {type: "step", text: "之后想调整布局，可在导航栏设置中切换“PC”或“手机”。选择会保存到当前浏览器；刷新后仍保持该模式。桌面浏览器可以用 `?mode=mobile` 或 `?mode=pc` 进行临时预览，这种 URL 参数会覆盖保存的模式。"},
    ]},
    {heading: "网站提示有新版本时", blocks: [
      {type: "paragraph", text: "页面会比较当前前端版本和服务器发布版本。检测到版本不一致时，会显示更新提示，提醒你刷新后载入新版本。刷新前先确认工作台当前编辑已保存，并留意云端方案是否已经同步；教程页面或评价草稿等尚未提交内容也可能因刷新丢失。"},
      {type: "step", text: "看到更新提示后，先查看页面是否有未保存内容。确认可以刷新后点击提示中的刷新操作；刷新完成后，导航和页面功能会按新版本重新加载。"},
    ]},
  ]},
  {id: "help-system", category: "教程与帮助", title: "交互引导与 Wiki 怎么选", summary: "从统一教程入口打开当前页面帮助、全站快速入门或详细 Wiki。", related: ["getting-started", "workspace", "curriculum", "tools-overview", "faq"], sections: [
    {heading: "统一教程入口会根据页面识别内容", blocks: [
      {type: "paragraph", text: "导航栏上的“？”是全站统一教程入口。点击后，窗口会根据当前页面优先提供该页的快速交互引导和对应 Wiki 主题；窗口底部也提供全站快速入门和完整详细教程入口。各页面不需要在内容区重复放置多个教程按钮。"},
      {type: "image", image: {number: "01", filename: "wiki-help-entry-pc.png", caption: "PC：导航栏问号打开教程入口", alt: "PC 导航栏教程按钮和教程选择窗口"}},
      {type: "image", image: {number: "02", filename: "wiki-help-entry-mobile.png", caption: "手机：顶部问号打开教程入口", alt: "手机顶部导航教程按钮和教程选择窗口"}},
    ]},
    {heading: "交互引导适合边看边操作", blocks: [
      {type: "paragraph", text: "交互引导会在当前页面突出显示某个区域，并用卡片说明它的用途。需要时点“下一步”继续；如果页面需要切换，系统会先打开对应页面或子页。点关闭按钮或“结束引导”可以退出，之后仍可从导航栏问号重新打开。"},
      {type: "paragraph", text: "部分引导步骤包含按钮或下载示例数据。点击前先阅读卡片说明；示例文件只用于熟悉导入流程，不会在下载时自动写入你的工作台。引导会高亮页面元素，但不代替你确认数据或保存计划。"},
      {type: "callout", title: "卡片挡住目标区域怎么办？", text: "先尝试调整窗口滚动位置或缩放；也可以关闭引导，在 Wiki 中查看图文步骤。引导只提供简短说明，完整规则以对应 Wiki 主题为准。"},
    ]},
    {heading: "Wiki 适合查完整步骤", blocks: [
      {type: "paragraph", text: "Wiki 按用户任务和页面功能分主题，说明入口位置、逐步操作、操作后的变化、状态含义和常见问题。左侧主题列表可切换文章，顶部搜索可按关键词查找。文章中的界面截图可点击放大；放大后可用左右方向键切换图片、按 Esc 关闭。"},
      {type: "paragraph", text: "如果从某个页面的教程入口进入 Wiki，会优先打开该页对应主题；想浏览其他功能，使用主题列表或搜索。若某个页面的行为与你看到的截图不一致，先检查当前设备模式、语言和网站版本。"},
    ]},
  ]},
  {id: "messages", category: "消息与更新", title: "网站公告与版本更新", summary: "查看全站公告和版本通知，理解本机已读标记，并在新版本提示后安全刷新。", related: ["site-navigation", "settings", "course-reviews", "faq"], sections: [
    {heading: "导航信封：网站公告和更新", blocks: [
      {type: "paragraph", text: "导航栏的信封图标打开全站“站内消息”，用于查看网站公告和更新；它不是课程评价的个人消息中心。信封角标显示当前浏览器中尚未标记已读的消息数量。", deviceText: {pc: "PC 版的消息面板从顶部导航栏的信封旁展开。", mobile: "手机版本的消息以底部抽屉显示。"}},
      {type: "image", image: {number: "01", filename: "wiki-site-messages-pc.png", caption: "PC：打开站内消息并浏览消息列表", alt: "PC 站内消息窗口列表和未读状态"}},
      {type: "image", image: {number: "02", filename: "wiki-site-messages-mobile.png", caption: "手机：顶部导航中的站内消息窗口", alt: "手机站内消息抽屉或弹窗"}},
    ]},
    {heading: "阅读公告并理解未读状态", blocks: [
      {type: "step", text: "点击信封图标打开面板。列表中的标签区分“网站声明”和“网站更新”；带“新”标记表示发布时间在最近七天内，红点表示这条消息在当前浏览器中尚未读过。"},
      {type: "step", text: "点击消息标题展开正文。展开时会自动把这条消息标为已读；也可以点击“全部已读”，把当前列表中的消息统一标记为已读。标记只保存在本机浏览器，不会删除公告正文。"},
      {type: "paragraph", text: "暂时没有消息时，面板会显示空状态。页面没有新消息不代表课程评价列表、公告页或账号数据发生了变化；需要时可关闭面板并回到对应功能查看。"},
      {type: "paragraph", text: "本机已读标记保存在浏览器数据中。清理网站数据或改用另一浏览器后，已读状态可能重置；公告列表本身由网站服务提供。"},
    ]},
    {heading: "版本更新提示", blocks: [
      {type: "paragraph", text: "页面打开后会读取服务器的版本信息，并定期再次检查；切回标签页或重新聚焦页面时也会检查。发现当前载入版本落后时，页面顶部会显示“网站有新版本”，并提供“立即刷新”。关闭提示只会暂时隐藏当前版本的提示，之后页面再次检查时仍可能出现。"},
      {type: "step", text: "点提示中的刷新操作后等待页面重新载入。若仍看到旧界面，可关闭该标签页后重新打开网站；再确认设备模式和网络状态。不要在云端同步状态显示冲突时贸然切换方案。"},
      {type: "callout", title: "课程评价消息在另一个入口", text: "课程评价页面顶部的“消息”是登录账号的个人消息中心，用于评价状态和账号通知；它有自己的未读状态与“全部已读”操作。具体操作请看“课程评价”主题。"},
    ]},
  ]},
  {id: "about", category: "关于与反馈", title: "项目介绍与问题反馈", summary: "了解网站介绍，并按页面指引提交使用问题、建议或内容纠错。", related: ["help-system", "faq"], sections: [
    {heading: "关于页面包含什么", blocks: [
      {type: "paragraph", text: "导航栏“关于我们”页面展示网站与开发介绍，以及问题反馈说明。说明文字中可能包含公众号文章、腾讯文档或其他外部链接，点击后会在新标签页打开。"},
      {type: "image", image: {number: "01", filename: "wiki-about-page-pc.png", caption: "PC：关于页面中的项目介绍和反馈说明", alt: "PC 关于页面项目介绍和问题反馈文字"}},
      {type: "image", image: {number: "02", filename: "wiki-about-page-mobile.png", caption: "手机：滚动阅读项目介绍和反馈说明", alt: "手机关于页面项目介绍和问题反馈内容"}},
    ]},
    {heading: "提交反馈前准备信息", blocks: [
      {type: "paragraph", text: "“问题反馈”区域提供腾讯文档链接和开发者联系方式。点击腾讯文档链接会在新标签页打开共享表格；反馈不是在 OfCourses 页面内提交的工单，填写后由你在外部文档中完成。"},
      {type: "paragraph", text: "请按页面中的反馈指引选择对应联系渠道。描述问题时，尽量写清所在页面、当时选择的设备模式、操作顺序、页面提示原文和预期结果；如果提供截图，先遮挡邮箱、姓名、验证码、访问令牌和其他个人信息。"},
      {type: "paragraph", text: "如果反馈与课程或培养方案内容有关，请附上年级版本、课程名称或编号、对应文件标题与页码/章节。涉及正式选课、学分认定或毕业审核时，仍需向书院或教务部门核实。"},
    ]},
  ]},
  {id: "curriculum", category: "培养方案", title: "查阅培养方案", summary: "确认年级对应版本，切换培养方案资料，在长文档中搜索并定位关键词。", related: ["curriculum-map", "degree", "faq"], sections: [
    {heading: "这个页面能帮你做什么", blocks: [
      {type: "paragraph", text: "培养方案页面把左侧的培养方案导图和右侧的文件资料放在一起。导图用于查看模块、课组与课程的组织结构；文件区用于阅读培养方案、教学计划、交叉培养指南和培养方案解读。手机屏幕较窄时，页面把两部分改为单独标签，需要在底部“导图”和“方案”之间切换。"},
      {type: "image", image: {number: "01", filename: "wiki-curriculum-docs-01-pc.png", caption: "PC：左侧查看培养方案导图，右侧阅读方案文件", alt: "PC 培养方案页左右分栏，左侧显示模块列表与视图切换，右侧显示文档搜索和培养方案正文"}},
      {type: "image", image: {number: "02", filename: "wiki-curriculum-docs-02-mobile.png", caption: "手机：点击底部“方案”查看文件资料", alt: "手机培养方案页的方案文件标签，顶部有文档搜索和文件切换按钮"}},
    ]},
    {heading: "先确认当前年级对应的版本", blocks: [
      {type: "paragraph", text: "培养方案会按账号识别到的入学年加载 2024、2025 或 2026 版本。未登录、账号没有可识别的年级，或没有对应版本时，页面使用 2024 版本。版本切换会同时影响课程数据和培养方案、教学计划文件。"},
      {type: "step", text: "打开培养方案页面，先查看右侧文件正文标题中的年份，例如“2024级本科培养方案”。这个年份说明当前阅读的资料属于哪个年级版本。核对课程要求或学分要求前，先确认它与你的入学年相符。"},
      {type: "step", text: "如果当前版本与你预期不符，确认是否已登录正确账号，以及账号设置中的入学年是否识别正确。不要只因课程名称相同就把不同年份的文件当成同一份；方案细节可能不同。"},
      {type: "callout", title: "没有登录时的版本", text: "没有账号年级信息时，网站会回退到 2024 版本。页面中的课程与条文此时只代表该版本，不能据此判断其他年级的培养要求。"},
    ]},
    {heading: "切换资料并理解每个标签", blocks: [
      {type: "paragraph", text: "文档区上方有资料标签。切换标签会替换右侧正在阅读的内容；当前搜索词会保留，方便在不同资料间继续查找。"},
      {type: "step", text: "“培养方案”包含对应年级的培养目标、培养要求、课程和学分规定。需要核对专业培养要求时，先从这里阅读相关章节。"},
      {type: "step", text: "“教学计划”按年级和学期列出课程安排等信息。它适合查看课程在计划中的安排；遇到与其他说明不一致的情况，回到正式方案文件和当期通知核对。"},
      {type: "step", text: "“交叉培养指南”提供交叉培养相关说明；“培养方案解读”以多页图片形式展示说明材料。阅读解读图片时，向下滚动页面逐页查看。"},
      {type: "step", text: "标签末尾的“+”会打开“文档链接”窗口，提供最新版培养方案云盘链接和交叉培养指南链接。外部链接会在新标签页打开。"},
    ]},
    {heading: "搜索长文档并定位每一处结果", blocks: [
      {type: "step", text: "在文档区域最上方的搜索框输入课程名称、课组名称或关键词。输入后，当前文字资料中的匹配内容会高亮，搜索框右侧会显示当前结果序号和总数，例如“2/5”表示当前位于 5 个结果中的第 2 个。"},
      {type: "step", text: "点击“最近”会跳到距离当前阅读位置最近的一处匹配；“上一个”和“下一个”会逐处移动，并在到达末尾或开头后循环。页面会滚动到对应文字附近，方便你阅读上下文。"},
      {type: "step", text: "如果其他文字资料也包含该词，搜索框下方会出现资料名称和匹配数量。点击其中一个资料按钮，右侧切换到那份文件，并继续显示该资料中的匹配结果。"},
      {type: "paragraph", text: "搜索范围包含培养方案、教学计划和交叉培养指南等文字资料；图片版的“培养方案解读”不能通过这个搜索框识别文字。搜索结果用于快速定位，判断条文时要阅读命中位置前后的完整段落、表格和限定条件。"},
    ]},
    {heading: "PC 与手机的操作差别", blocks: [
      {type: "paragraph", text: "培养方案页提供课程结构导图和正式资料两种内容，导图用于浏览关系，资料用于核对正式要求。", deviceText: {pc: "PC 版同时显示导图和文档；拖动中间分隔条可以调整两侧宽度。", mobile: "手机版本一次显示一个区域：点页面底部“导图”查看课程结构，点“方案”阅读资料。"}},
    ]},
    {heading: "以正式文件和最新通知为准", blocks: [
      {type: "paragraph", text: "网站资料便于查找和理解。涉及实际选课资格、课程是否开设、学分认定或最新政策时，请核对书院与教务部门发布的正式文件及当期通知。搜索到某条规则后，不要只截取关键词所在的一行，应一并阅读其适用对象、前置条件和例外说明。"},
    ]},
  ]},
  {id: "curriculum-map", category: "培养方案", title: "培养方案导图", summary: "用列表、树状和关系视图浏览课程、课组与模块的结构，并定位课程间的归属关系。", related: ["curriculum", "degree", "workspace-search"], sections: [
    {heading: "导图展示什么", blocks: [
      {type: "paragraph", text: "培养方案导图把当前年级版本中的模块、课组和课程组织成可浏览的结构。它用于查看课程归属和课组之间的关系；具体修读要求、课程替代规则和毕业认定仍要阅读对应年级的培养方案文件。"},
      {type: "image", image: {number: "01", filename: "wiki-curriculum-map-list-pc.png", caption: "PC：以列表方式展开模块、课组和课程", alt: "PC 培养方案导图列表视图，显示模块及课程层级"}},
      {type: "image", image: {number: "02", filename: "wiki-curriculum-map-mobile.png", caption: "手机：切换到导图区域浏览课程结构", alt: "手机培养方案导图区域与视图切换控件"}},
    ]},
    {heading: "三种视图的区别", blocks: [
      {type: "paragraph", text: "“列表”按模块、课组和课程层级排列，适合顺着目录逐项查看；“树状”以分支形状突出上级与下级关系；“关系”以节点连线展示课程与课组之间的关联，适合探索某门课属于哪些课组，或哪些课组共享课程。"},
      {type: "step", text: "在导图区域选择“列表”“树状”或“关系”视图。切换后只是改变课程关系的呈现方式，使用的仍是当前年级版本的数据。", deviceText: {pc: "PC 版的视图切换控件位于导图上方。", mobile: "手机版本若正在看方案文件，先点页面底部“导图”回到导图，再选择视图。"}},
      {type: "image", image: {number: "03", filename: "wiki-curriculum-map-tree-pc.png", caption: "PC：树状视图展示模块、课组和课程之间的层级", alt: "PC 培养方案导图树状视图，左侧模块向右连接多个课组和课程节点"}},
      {type: "callout", title: "视图名称会随页面宽度收缩", text: "在窄屏上，视图控件可能只显示图标。切换前可查看图标含义或提示文字；如果面板过窄，先收起其他导航或切回列表视图。"},
    ]},
    {heading: "在列表和树状视图中定位", blocks: [
      {type: "step", text: "使用搜索框输入课程名、课程编号或课组关键词。搜索会缩小或定位结果；清空搜索词后可恢复完整结构。"},
      {type: "step", text: "点模块或课组前的展开控件查看下一级内容。需要集中浏览某一部分时，可以使用工具栏的批量展开、收起或重置操作。重置只影响导图当前的展开视图，不会修改课程计划。"},
      {type: "paragraph", text: "列表视图中的图钉控件用于固定重点模块或课组，减少自动收起对浏览的影响。再次操作可以取消固定；固定只影响当前浏览时的节点展开状态。"},
      {type: "paragraph", text: "课程显示上限滑杆限制同时呈现的课程节点数量。调低可以减少画面密度；想查看更多课程时再提高上限。滑杆改变的是可视节点数量，不会从培养方案数据中删除课程。"},
    ]},
    {heading: "在关系视图中检查关联", blocks: [
      {type: "step", text: "选择“课程”视角后，选择或点击课程节点，查看它关联的课组和模块；适合回答“这门课属于哪些培养方案分组”。"},
      {type: "step", text: "选择“课组”视角后，勾选想比较的课组，图中会显示这些课组共同包含的课程。若节点太多，可调整对比数量上限或共享课程数量条件，先让关系图聚焦于你要比较的范围。"},
      {type: "paragraph", text: "选中节点可查看其课程、课组或模块关系；关系图较密时先减少同时比较的课组。", deviceText: {pc: "PC 版可将鼠标悬停在节点上查看名称、模块或学分提示。", mobile: "手机版本没有鼠标悬停，点节点或相关控件查看详情。"}},
      {type: "image", image: {number: "04", filename: "wiki-curriculum-map-relation-pc.png", caption: "PC：关系视图中比较课程与课组关联", alt: "PC 培养方案导图关系视图，课程和课组节点由连线关联"}},
    ]},
    {heading: "读图时的核对顺序", blocks: [
      {type: "step", text: "先确认账号年级或文件标题中的培养方案年份；再在导图中定位模块、课组和课程；最后回到培养方案正文搜索该课程或课组，阅读完整条款及例外说明。"},
      {type: "paragraph", text: "导图可以帮助你快速理解结构，但课程节点或连线本身不表示你已满足先修、选课资格、课程开设条件或毕业审核要求。"},
    ]},
  ]},
  {id: "tools-overview", category: "综合工具", title: "综合工具：从哪个工具开始", summary: "学位评定、AI 推荐助手和课程评价分别解决不同问题；它们的课程数据来源需分别检查。", related: ["degree", "ai-assistant", "course-reviews", "workspace", "curriculum"], sections: [
    {heading: "先根据你要解决的问题选择工具", blocks: [
      {type: "paragraph", text: "“综合工具”页面包含三个子页：学位评定用于预估课程记录与培养方案要求的对应进度；AI 推荐助手用于围绕课程资料和选课计划提问；课程评价用于搜索、阅读和分享课程体验。它们处理的问题不同，进入后先读页面标题和数据来源提示。"},
      {type: "image", image: {number: "01", filename: "wiki-tools-overview-pc.png", caption: "PC：综合工具的子页入口与当前工具", alt: "PC 综合工具页面的学位评定、AI 助手和课程评价导航"}},
      {type: "image", image: {number: "02", filename: "wiki-tools-overview-mobile.png", caption: "手机：在综合工具中切换三个子页", alt: "手机综合工具的三个子页切换导航"}},
    ]},
    {heading: "三个工具如何配合使用", blocks: [
      {type: "step", text: "要先确认培养方案要求，打开“培养方案”页核对你的年级文件和条款。这个页面是阅读课程规则与正式资料的入口。"},
      {type: "step", text: "要根据已有课程记录查看培养进度，进入“学位评定”，确认它当前关联了哪份记录。工具使用自己的数据关联状态。"},
      {type: "step", text: "要讨论下一学期安排，进入“AI 推荐助手”，确认数据来源、目标学期和是否向提问附带课程记录，再输入问题。AI 回答用于参考。"},
      {type: "step", text: "要了解同学的授课体验或发布自己的评价，进入“课程评价”。课程评价内容与工作台学期记录相互独立；发布前需登录并阅读社区规则。"},
    ]},
    {heading: "课程数据不会因为切换子页自动共享", blocks: [
      {type: "paragraph", text: "工作台、学位评定和 AI 助手的课程记录入口分别管理。某个工具显示“已关联”或“已导入”，不代表另一个工具也已更新。工作台保存新记录后，回到学位评定确认使用最新来源；AI 页面则检查其数据来源面板和“提问时附带”选项。课程评价不读取个人学期记录。"},
      {type: "callout", title: "刷新后仍在原综合工具子页", text: "综合工具会在当前浏览器标签页的会话存储中记住最近打开的子页。浏览器刷新后通常会回到该子页；关闭会话或使用新标签页时可能回到默认子页。"},
    ]},
    {heading: "从当前页面打开教程", blocks: [
      {type: "paragraph", text: "点击导航栏的“？”会打开统一教程入口。系统会优先显示你当前子页的引导和 Wiki 主题；从窗口底部仍可进入全站快速入门和完整 Wiki。"},
    ]},
  ]},
  {id: "degree", category: "综合工具", title: "学位评定", summary: "导入或关联课程记录，逐项阅读不同评定轨道的进度，并手动选择需要指定的模块。", related: ["tools-overview", "workspace", "workspace-data", "curriculum", "curriculum-map"], sections: [
    {heading: "先确认数据来源", blocks: [
      {type: "paragraph", text: "学位评定根据课程记录和当前培养方案版本计算各轨道、模块的进度。数据可以来自工作台导出的 OfCourses JSON、当前浏览器中的工作台记录，或登录账号下的云端方案。评定页的数据关联由本工具单独管理，工作台保存新记录后需要确认本页是否已读取最新数据。"},
      {type: "image", image: {number: "01", filename: "wiki-degree-source-pc.png", caption: "PC：学位评定中的本地数据与云端方案入口", alt: "PC 学位评定页的数据来源和导入操作"}},
      {type: "image", image: {number: "02", filename: "wiki-degree-source-mobile.png", caption: "手机：学位评定数据来源控件", alt: "手机综合工具学位评定页面的数据关联操作"}},
      {type: "step", text: "打开“综合工具 → 学位评定”，先看进度区域上方的数据状态。选择本地导入时，使用工作台“方案管理”导出的 JSON；选择云端方案时，登录后从方案列表选择。若未登录或没有可用云端方案，页面可能读取当前浏览器的工作台记录；以实际来源提示为准。"},
      {type: "step", text: "导入或关联完成后，核对页面显示的学期数、课程数、总学分或方案名称。数字为空或与工作台不符时，先重新关联正确来源，再读评定结果。"},
      {type: "paragraph", text: "课程记录关联到学位评定之后，仍需区分“实际修读记录”和“计划中的预选记录”。工具的计算结果只基于被导入或读取的数据，不会自动知道教务系统中哪些课程已最终通过。"},
    ]},
    {heading: "各评定轨道的门槛概览", blocks: [
      {type: "paragraph", text: "以下是当前代码呈现的轨道规则摘要，具体课程集合会随 2024、2025、2026 等培养方案版本读取。先确认年级版本，再用培养方案文件核对原文；如果页面规则摘要和文件不一致，以书院正式文件及其当期解释为准。"},
      {type: "paragraph", text: "AE（航空航天工程）：完成模块 1 的 A 课组，并从模块 1 的 B 课组选修，A、B 课组合计达到 24 学分。"},
      {type: "paragraph", text: "EM（工程力学）：基本结构为模块 1 的 A 课组与 B 课组合计 24 学分；此外要求修读弹性力学（30310084）。页面会单独提示指定课程是否满足。"},
      {type: "paragraph", text: "PE（能源与动力工程）：完成模块 2 的 A 课组，并从模块 2 的 B 课组选修，合计达到 24 学分。"},
      {type: "paragraph", text: "IE（工业工程）：在模块 9–13 中确定一个主修模块并完成其 A 课组，再从 III 类（模块 9–13）的其余课程中选修，合计达到 24 学分。"},
      {type: "paragraph", text: "SE（软件工程）：在模块 4–8 中确定一个主修模块并完成其 A 课组，再从 II 类（模块 4–8）的其他课程中选修，合计达到 24 学分。"},
      {type: "paragraph", text: "CE（交叉工程）：选择一个模块作为主修并完成其 A 课组；普通路径还要求至少有一门计入记录的跨类课程，同时满足“位于主修模块 A/B 课组之外”和“原始类别不同于主修模块所属类别”。普通路径按 21 学分目标计算。当前代码另有模块 3 的特殊路径：模块 3 的 A、B 课组全部完成时，会按特殊交叉方案判为完成。只看到进度百分比时，还要展开卡片检查主修 A 组和跨类条件。"},
      {type: "paragraph", text: "CED（交叉工程双学位）：选择两个不同类别的模块作为专业一和专业二；完成专业一模块 A 课组，在专业二模块 A 课组中取得至少 9 学分；两个模块内课程合计至少 21 学分，重复课程只计一次。三项条件需要同时满足。"},
      {type: "callout", title: "门槛摘要不是官方审核", text: "轨道名称、课程归属、学分认定和年级版本都可能影响结果。以上内容是帮助理解评定卡片的代码摘要，不代替正式培养方案、教务认定或书院审核。"},
    ]},
    {heading: "选择 CE 或 CED 的模块", blocks: [
      {type: "paragraph", text: "部分轨道允许程序根据当前课程记录自动挑选进度较高的模块或模块组合；你也可以在页面的模块选择控件中手动指定。手动选择会影响该轨道的进度显示，但不会修改工作台课程记录。"},
      {type: "step", text: "在 CE 区域选择主修模块。程序会按你指定的模块重新计算主修 A 课组和跨类课程进度。想恢复自动推荐时，使用页面提供的重置/自动选择入口。"},
      {type: "step", text: "在 CED 区域分别选择专业一和专业二模块。两者必须满足页面提示的跨类别条件；若选择无效组合，界面会显示说明或自动纠正提示。指定完成后检查第二专业 A 组学分、两模块总学分和主修 A 组状态。"},
      {type: "paragraph", text: "CE 和 CED 的手动选择保存在当前浏览器中。它们是本页的评定视角设置，不属于工作台课程记录，也不会随工作台 JSON 备份一起导出。"},
    ]},
    {heading: "如何阅读进度卡片", blocks: [
      {type: "paragraph", text: "每个轨道卡片会显示当前计算的完成比例、已计入学分、目标学分，以及相关主修课组或选修范围。进度条用于比较当前记录与该工具内规则的距离；页面标记“完成”表示这些数据满足程序条件，不表示已经通过正式审核。"},
      {type: "step", text: "如果某轨道进度低于预期，先核对数据来源和培养方案年份；再展开卡片查看哪些主修课组、指定课程或学分条件未满足。"},
      {type: "step", text: "如果已修课程没有计入，核对课程编号、课程学分、所属课组以及导入记录是否正确。自定义课程可能缺少课程目录中的课号和课组关系，因此未必能参与每项模块判断。"},
    ]},
    {heading: "使用结果的边界", blocks: [
      {type: "paragraph", text: "学位评定是个人规划和自查工具。它按网站课程数据及程序规则计算，不能确认教务系统中的成绩状态、课程替代审批、个人资格或最终学位授予。遇到临界学分、跨模块归属或政策变更，联系书院并核对正式文件。"},
    ]},
  ]},
  {id: "ai-assistant", category: "综合工具", title: "AI 选课助手", summary: "检查课程数据来源和推荐目标学期，向 AI 助手提问、阅读状态提示并导出对话。", related: ["tools-overview", "workspace", "workspace-data", "degree", "curriculum"], sections: [
    {heading: "先了解助手如何使用课程资料", blocks: [
      {type: "paragraph", text: "AI 选课助手可以围绕本站课程目录和培养方案资料回答问题。关联个人课程记录后，可进一步讨论已修课程、目标学期、课程推荐或学位评定进度。工作台、AI 助手和学位评定的数据关联状态分别管理；在 AI 页先确认显示的来源和课程数量。"},
      {type: "image", image: {number: "01", filename: "wiki-ai-assistant-pc.png", caption: "PC：AI 助手的数据来源、模型和提问区域", alt: "PC AI 助手页面显示关联课程记录、数据来源、目标学期和输入框"}},
      {type: "image", image: {number: "02", filename: "wiki-ai-assistant-mobile.png", caption: "手机：AI 助手课程数据面板与输入区", alt: "手机 AI 助手页面显示课程来源面板和消息输入框"}},
    ]},
    {heading: "选择课程记录来源", blocks: [
      {type: "step", text: "打开“综合工具 → AI 推荐助手”，先看输入框上方的课程数据面板。已经关联时，面板显示学期数、课程数和学分数；没有关联时会说明可从工作台、云端方案或本地 JSON 获取数据。"},
      {type: "step", text: "选择“工作台”会读取当前浏览器工作台记录；工作台变化后可点“刷新”重新读取。选择“本地文件”后，上传工作台导出的 OfCourses JSON；该文件来源保存在浏览器，以后可以继续作为 AI 输入来源。"},
      {type: "step", text: "选择“云端方案”需要先登录并且账号下至少有一套云端方案。挑选方案后，AI 助手读取这套方案的只读快照；这不会把工作台切换到该方案。云端来源只在当前页面会话中有效，刷新后可能回到工作台或本地文件来源。"},
      {type: "paragraph", text: "来源面板显示的课程数量可帮助核对，但不代表每条历史数据都已由学校验证。课程记录不正确时，先回到来源处修正或重新导入。"},
    ]},
    {heading: "控制每次提问是否附带个人数据", blocks: [
      {type: "step", text: "关联课程后，查看“提问时附带”复选框。勾选时，本次提问会把显示的个人课程数据交给模型分析；取消勾选后，个人课程背景和基于它计算的学位/推荐信息不随提问发送。"},
      {type: "paragraph", text: "课程记录仅随单次请求发送，网站服务端不保存对话正文或上传记录；对话消息保存在当前浏览器的本地存储中，最近活动后 30 分钟有效，超过后自动清除。请仍避免输入不必要的个人信息，并在使用声明中查看当前隐私说明。"},
      {type: "callout", title: "断开数据不等于删除对话", text: "取消“提问时附带”只影响后续请求；已经显示在聊天记录中的问题和回答仍会保留在当前浏览器，直到你开启新对话或本地记录过期。"},
    ]},
    {heading: "设定推荐目标学期并开始提问", blocks: [
      {type: "step", text: "在数据面板选择“推荐目标学期”。默认值会根据当前关联课程记录和网站当前学期自动推算；你也可以从下拉框手动选择。这个设置告诉推荐算法你准备规划哪个学期，不会更改工作台的目标学期。"},
      {type: "step", text: "在输入框写明年级、目标学期、希望的课程方向和限制条件。例：‘我准备规划大二秋季，已修基础课如面板所示，希望继续了解软件方向课程，请先列出需要核对的先修条件。’不要只写“给我推荐几门课”，因为目标与限制越清楚，越容易判断回答是否贴合。"},
      {type: "step", text: "按 Enter 发送；需要在同一条问题中换行时，按 Shift+Enter。回答可能先显示检索或生成状态，再逐步出现正文。遇到网络错误或额度提示时，先读页面说明，必要时调整问题长度或稍后重试。"},
      {type: "paragraph", text: "助手可能展示“正在检索课程数据”或方向提示。推荐问题会先调用本站推荐算法生成候选，再由模型解释计算结果；不要把模型语言流畅度当成课程事实来源。"},
    ]},
    {heading: "模型档位、额度与新对话", blocks: [
      {type: "paragraph", text: "当服务器开放多个模型档位时，输入区上方会显示对应选择器。档位和额度由服务端配置，可能随时间变化；以页面显示的模型名称、可用状态、每日额度和错误提示为准，不要依赖旧截图中的数字。"},
      {type: "step", text: "想换一个独立话题，点击“开启新对话”。当前聊天记录会从页面和浏览器本地聊天记录中清除，输入框也回到新会话状态；如果要保留旧内容，先用“导出对话 txt”。"},
      {type: "paragraph", text: "刷新页面后，未超过 30 分钟的本地会话通常会恢复。过期会话会自动清除；对话记录不会跨浏览器或设备同步。"},
    ]},
    {heading: "阅读回答、声明与导出", blocks: [
      {type: "step", text: "首次使用或声明版本更新后，先打开“使用声明”阅读服务范围、数据处理和额度说明，并选择是否同意。拒绝后不能发送提问；以后可从页面工具栏重新打开声明。"},
      {type: "step", text: "需要离线保存对话时，点击“导出对话 txt”。导出文件会包含当前对话及声明文本，下载到设备后由你自行保管；导出不会替代工作台 JSON 备份。"},
      {type: "paragraph", text: "模型可能误解问题、遗漏课程条件或使用过时信息。遇到具体课程开设、先修规定、学分认定或毕业要求，请用培养方案页核对完整条款，并查看书院及教务当期通知。"},
    ]},
  ]},
  {id: "course-reviews", category: "综合工具", title: "课程评价", summary: "搜索课程、阅读评价、理解热度榜与互动，并发布和管理自己的评价。", related: ["tools-overview", "accounts", "messages", "faq"], sections: [
    {heading: "先认识课程评价页面", blocks: [
      {type: "paragraph", text: "课程评价是同学分享课程体验的社区页面，和工作台课程记录分开保存。页面提供搜索、评价列表、热度榜、消息和“我的评价”；发布评价、互动或举报需要登录。", deviceText: {pc: "PC 版通常左侧浏览评价，右侧显示发布入口与热度榜。", mobile: "手机版本将搜索、发布入口和列表排成窄屏页面，顶部可打开消息、“我的评价”和身份设置。"}},
      {type: "image", image: {number: "01", filename: "wiki-course-reviews-pc.png", caption: "PC：课程搜索栏和首字母快速索引", alt: "PC 课程评价页的课程搜索栏、放大镜和首字母索引区域"}},
      {type: "image", image: {number: "02", filename: "wiki-course-reviews-mobile.png", caption: "手机：发布入口、热度榜、搜索和首字母索引", alt: "手机课程评价页顶部区域，显示我要评价、热度榜、搜索栏和首字母索引"}},
    ]},
    {heading: "搜索课程并浏览评价", blocks: [
      {type: "step", text: "在搜索框输入课程名，等待匹配条目出现后点击目标课程。页面会进入该课程的评价列表，顶部显示当前课程筛选；如果名称相近，先核对课程条目名称。"},
      {type: "step", text: "也可以使用搜索下方的首字母索引快速浏览课程条目。只有当前确实有匹配课程时才会显示相应字母；点字母后，列表会缩小到该首字母范围。"},
      {type: "step", text: "课程评价流提供“最新”和“热门”排序。最新按时间查看内容；热门按互动情况排序。列表采用逐页加载，向下滚动到列表末尾时会继续加载，不需要一次性找到分页按钮。"},
      {type: "step", text: "正在查看某门课程或首字母结果时，点“取消筛选”返回未筛选的评价流。处于筛选状态时，热度榜和规则说明会隐藏；取消筛选后会重新显示。"},
    ]},
    {heading: "查看热度榜", blocks: [
      {type: "paragraph", text: "热度榜提供月榜和年榜切换，分别统计最近 30 天和最近 365 天已发布、且热度分大于 0 的评价，最多列出十项。热度分按互动计算：“赞”+“实用！”×2+“观望中”−“真的吗？”−“不实用”×2；因此它反映互动反馈，不是课程质量或普遍口碑分。"},
      {type: "paragraph", text: "列表顶部的单行摘要会自动轮播榜单前几条；点摘要或展开控件可以查看完整榜单。编号表示当前返回榜单中的位置，切换月榜/年榜或刷新数据后可能变化；如果榜单为空，不会显示虚构的名次。"},
      {type: "image", image: {number: "01", filename: "wiki-course-reviews-pc.png", caption: "PC：热度榜位于课程评价页面右侧", alt: "PC 完整课程评价页面中，右侧的热度榜已用红框标出", focus: {crop: {x: 0, y: 0, width: 100, height: 62}, boxes: [{x: 79, y: 16, width: 18, height: 18}], arrows: [{fromX: 69, fromY: 14, toX: 83, toY: 19}]} }},
      {type: "image", image: {number: "02", filename: "wiki-course-reviews-mobile.png", caption: "手机：热度榜位于发布入口和搜索栏之间", alt: "手机课程评价页面中，发布入口下方的热度榜已用红框标出", focus: {crop: {x: 0, y: 0, width: 100, height: 70}, boxes: [{x: 2, y: 38.1, width: 96, height: 6.9}], arrows: [{fromX: 83, fromY: 36.3, toX: 76, toY: 38.7}]} }},
      {type: "step", text: "点击“月榜”或“年榜”切换统计范围，等待榜单完成加载。若该范围暂无已发布且热度为正的评价，页面会显示空状态；审核中的帖子不会作为已发布内容进入榜单。"},
      {type: "paragraph", text: "热度榜用于发现近期互动较多的内容，不等于课程质量、难度或普遍口碑排名。点榜单条目可进入相应课程评价。"},
    ]},
    {heading: "阅读评价并进行互动", blocks: [
      {type: "paragraph", text: "已公开的评价卡片会显示课程、署名、发布时间和正文，并提供五类反馈：“赞”“实用！”“观望中”“真的吗？”和“不实用”。按按钮文字选择最贴近你感受的一项；它们是互动反馈，不是课程星级，也不应取代礼貌讨论。互动需要登录，尚在审核中的评价不能互动。"},
      {type: "step", text: "登录后点击一个或多个互动按钮提交反馈。再次点击已选按钮可以取消；“赞”“实用！”“观望中”“真的吗？”可以分别选择，而“不实用”与这四项互斥：点亮“不实用”会清除你在同一评价上的其他反馈，改选其他反馈也会清除“不实用”。页面会更新对应计数和你的选中状态；互动失败时，卡片下方会显示错误提示。"},
      {type: "paragraph", text: "热度榜会按互动类型加权统计：赞计 1 分、实用计 2 分、观望计 1 分；“真的吗？”扣 1 分，“不实用”扣 2 分。热度分用于帖子排序，不是对课程或评价作者的综合评分。"},
      {type: "step", text: "如果评价涉及广告、无关内容、人身攻击或隐私问题，点击卡片上的“⋯”并选择“举报”，填写可选理由后提交。举报会交由管理员复核；不要重复提交同一条举报。"},
      {type: "paragraph", text: "评价卡片右上角的删除操作只用于你自己的评价。删除前确认选择的是正确条目；删除后列表会重新加载，页面没有恢复入口。"},
    ]},
    {heading: "发布一条新评价", blocks: [
      {type: "step", text: "点击“我要评价”。未登录时，页面会先打开登录窗口；完成登录后重新点击发布入口。"},
      {type: "step", text: "在课程输入框搜索已存在的课程评价条目并选择。尽量选择已有条目，以免同一课程出现多个名称略有不同的条目。找不到时，可以在候选列表中创建新条目；发布后会为该课程建立评价主题。"},
      {type: "step", text: "在正文框描述真实上课体验。正文至少 5 个字符，最多 2000 个字符。可以写考核与签到、给分、作业任务量、授课质量等具体感受；避免人身攻击、泄露他人隐私或损害他人名誉。"},
      {type: "image", image: {number: "01", filename: "wiki-course-reviews-compose-pc.png", caption: "PC：完整发布表单，包括课程、正文、署名选择、社区说明和提交操作", alt: "PC 课程评价发布表单，显示课程输入、评价正文、署名选项、社区说明和提交按钮"}},
      {type: "image", image: {number: "02", filename: "wiki-course-reviews-compose-mobile.png", caption: "手机：完整发布表单，包括课程、正文、署名选择、社区说明和提交操作", alt: "手机课程评价发布表单，显示课程输入、评价正文、署名选项、社区说明和提交按钮"}},
      {type: "step", text: "在署名选项中选择实名或昵称。公开评价卡片使用你选择的署名；审核人员能看到账号实名信息与昵称。检查课程和正文后点击“提交”，再读确认页面并确认提交。"},
      {type: "paragraph", text: "所有评价需要经过人工审核后才会在公开列表出现，因此刚提交后暂时看不到是正常情况。提交成功后，评价会进入“我的评价”，显示审核中或已发布等状态。"},
      {type: "callout", title: "关闭发布窗口会提示确认", text: "尚未提交时点击窗口外部或关闭按钮会出现放弃编辑确认。选择“继续编辑”保留草稿；选择“放弃”则关闭当前表单，本地不会保存草稿。"},
    ]},
    {heading: "管理“我的评价”", blocks: [
      {type: "step", text: "点击课程评价顶部的“我的评价”打开个人评价记录。页面会汇总全部、已发布、审核中等数量，并按时间列出你的评价。空状态下可直接点击“发表第一条评价”。"},
      {type: "image", image: {number: "01", filename: "wiki-course-reviews-mine-pc.png", caption: "PC：我的评价状态统计、评价记录和卡片操作", alt: "PC 我的评价窗口显示状态统计、本人发表的评价、发布时间、删除入口和互动按钮"}},
      {type: "image", image: {number: "02", filename: "wiki-course-reviews-mine-mobile.png", caption: "手机：我的评价状态统计和评价记录", alt: "手机我的评价页面显示评价数量、本人发布的评价正文和卡片操作"}},
      {type: "paragraph", text: "审核未通过的评价会显示“未通过”状态；如果管理员提供了原因，也会显示在状态旁。当前页面没有对原评价就地修改的入口。请先读完处理原因和课程评价规则；如果页面没有给出下一步操作，使用页面提供的反馈渠道确认后续处理方式。已发布评价可从记录中查看，也可以按卡片操作删除。"},
      {type: "paragraph", text: "如果我的评价无法加载，检查网络后点击“重新加载”。加载错误与“还没有评价”的空状态不同：前者有重试入口，后者表示当前账号没有记录。"},
    ]},
    {heading: "课程评价消息与规则", blocks: [
      {type: "step", text: "点击“消息”打开消息中心，查看评价状态或账号相关通知。未读消息会有状态标记；可以逐条点“标为已读”，或点“全部已读”。标记已读只改变未读状态，不会删除消息。"},
      {type: "image", image: {number: "01", filename: "wiki-course-reviews-inbox-pc.png", caption: "PC：课程评价个人消息中心的空状态", alt: "PC 课程评价消息中心显示暂无新消息和消息用途说明"}},
      {type: "image", image: {number: "02", filename: "wiki-course-reviews-inbox-mobile.png", caption: "手机：课程评价个人消息中心的空状态", alt: "手机课程评价消息中心显示暂无新消息和账号通知说明"}},
      {type: "step", text: "点击“规则说明”阅读社区约定：可以写主观感受和避雷内容，但应理性友善、就事论事，不得攻击个人、泄露隐私或影响他人名誉。所有评价需要人工审核，公开展示可能有延迟。"},
      {type: "paragraph", text: "个人昵称可以在页面身份菜单中修改；实名来源于账号邮箱前缀，不可在课程评价页更改。昵称修改存在页面提示的频率限制。"},
    ]},
  ]},
  {id: "faq", category: "常见问题", title: "常见问题", summary: "遇到数据、页面模式、筛选或工具状态异常时，按症状逐步排查。", related: ["getting-started", "workspace", "workspace-data", "curriculum", "tools-overview", "settings", "ai-assistant", "course-reviews"], sections: [
    {heading: "刷新后页面变回旧版本", blocks: [
      {type: "paragraph", text: "如果网站显示新版本提示，先检查工作台是否有未保存改动、AI 对话或评价表单是否需要导出/提交，然后使用提示中的刷新操作。版本切换不一致时，刷新会重新加载网页资源。"},
      {type: "step", text: "刷新后仍显示旧界面时，关闭当前标签页并重新打开网站；确认不是浏览器恢复了旧标签或离线页面。若页面持续提示版本不一致，记录提示截图和浏览器信息后反馈。"},
    ]},
    {heading: "工作台记录没有出现在另一台设备", blocks: [
      {type: "paragraph", text: "工作台本地记录按浏览器保存，不会自动跨设备共享。若使用云端方案，先在原设备方案管理中确认当前方案和“已同步”状态；若没有云端方案，在原设备导出 JSON 并将文件安全传到目标设备，再导入。"},
      {type: "callout", title: "切勿先清理原设备", text: "在目标设备核对导入记录正确前，不要清理原浏览器网站数据或删除云端方案。建议始终保留一份 JSON 备份。"},
    ]},
    {heading: "工作台没有课程，或筛选后没有结果", blocks: [
      {type: "paragraph", text: "工作台目录只显示当前培养方案版本中的课程数据。先清空搜索框，再把课程组/类别、推荐学期、模块筛选恢复为全部；确认选择了目标学期后再搜索课程名称或编号。"},
      {type: "paragraph", text: "课程目录中的筛选条件会叠加生效；手机端点“完成”只是收起筛选抽屉，不会清除条件。课程目录为空时，也检查当前年份版本和网络加载提示。"},
    ]},
    {heading: "学位评定或 AI 没有读到最新课程", blocks: [
      {type: "paragraph", text: "工作台、学位评定和 AI 助手各自管理数据来源。先确认工作台已保存；再到学位评定重新关联本地文件或云端方案；AI 助手则选择“工作台”后点“刷新”，或重新选择本地文件/云端快照。"},
      {type: "paragraph", text: "如果数据数量正确但评定进度不符，核对培养方案版本、课程编号及所属课组。自定义课程不一定具备正式目录课程的所有属性和课组关系。"},
    ]},
    {heading: "手机上出现电脑布局或页面被裁切", blocks: [
      {type: "paragraph", text: "手机浏览器开启“电脑模式”时，浏览器可能请求桌面版网页；网站也会依据触控特征检测设备。阅读首次出现的设备模式建议，或在导航设置中明确选择“手机”或“PC”。"},
      {type: "paragraph", text: "“手机设备”与“手机页面模式”不是同一概念。手机浏览器可选择 PC 模式查看桌面布局，但内容可能需要横向滚动；要使用专门的触屏布局，请切换到手机页面模式。"},
    ]},
    {heading: "账号登录后方案看起来不对", blocks: [
      {type: "paragraph", text: "先打开工作台“方案管理”，核对“当前归属”显示的方案名。登录后若账号已有多套云端方案，必须选择要继续使用的方案；不要只根据登录成功判断已经绑定了预期数据。发现同步冲突时，先导出本地 JSON，再按冲突窗口确认保留来源。"},
    ]},
    {heading: "课程评价提交后没有公开显示", blocks: [
      {type: "paragraph", text: "课程评价需要人工审核，提交成功后会先出现在“我的评价”的审核状态中；审核通过后才会进入公开评价列表。检查课程评价消息和“我的评价”中的处理结果。若状态为“未通过”，阅读旁边显示的原因；页面没有原评价就地编辑入口时，按页面反馈渠道确认如何处理，不要假定可以直接修改并重发。"},
    ]},
    {heading: "找不到某个按钮或页面与截图不同", blocks: [
      {type: "paragraph", text: "先确认当前语言、浅色/深色主题和 PC/手机页面模式，再检查截图对应的页面位置。浏览器窗口宽度会影响布局；手机浏览器的电脑模式不等同于手机布局。必要时从导航栏“？”打开当前页教程或在 Wiki 搜索按钮名称。"},
    ]},
  ]},
];

const GUIDE_EN: GuideArticle[] = [
  {id: "getting-started", category: "Getting started", title: "Where to start", summary: "Set up course history, plan a target semester, then open other tools when you need them.", related: ["workspace", "tools-overview", "curriculum"], sections: [
    {heading: "A suggested first session", paragraphs: ["OfCourses brings course history, semester planning, curriculum materials, and supporting tools together. Start with one task: import existing records or build a plan from an empty workspace."], steps: ["Open Workspace. To import existing data, use Plans in the Course History area and choose a JSON file; or start by adding courses manually.", "Choose a target semester in the preselection area. The current semester is detected and displayed automatically.", "Search the catalog and click “+” beside a course to add it to your preselection.", "Review the selected courses and page notices, then use the save control in the preselection area. When editing an existing semester, follow the save or cancel prompts.", "Use Plans to export a local JSON backup. After signing in and linking a cloud plan, check its sync status before switching devices."]},
    {heading: "Interface images", images: [
      {number: "01", filename: "wiki-05-workspace-overview-pc.png", caption: "PC Workspace entry and its three main areas"},
      {number: "02", filename: "wiki-06-workspace-overview-mobile.png", caption: "Workspace entry and area navigation in mobile mode"},
    ]},
    {heading: "Where to go next", paragraphs: ["Curriculum contains cohort-specific documents and a map of course relationships. Tools contains Degree Evaluation, the AI Assistant, and Course Reviews. The tutorial button in the navigation prioritizes help for the page you are viewing, with links to the full site walkthrough and Wiki."]},
    {heading: "Data and privacy", paragraphs: ["Local course records stay in the current browser. Export a backup before clearing site data or changing devices. Cloud features require signing in and choosing or creating a cloud plan. Keep exported files containing personal course information private."]},
  ]},
  {id: "site-navigation", category: "Getting started", title: "Find your way around the site", summary: "Learn where the five main pages and shared controls are, and what the site restores after a refresh.", related: ["getting-started", "workspace", "settings", "help-system", "messages"], sections: [
    {heading: "Where the five main pages are", paragraphs: ["On a PC, use the main navigation across the top. On a phone, use the five items along the bottom. The navigation changes the page; it does not automatically import course records from one tool into another.", "The five pages are Home, Curriculum, Workspace, Tools, and About Us. The current page is marked with a selected color or state. On a phone using the desktop-site option, follow the layout currently shown or switch the guide version with the device selector."], steps: ["Select a main navigation item to open that page. On a phone, the same destinations are in the bottom navigation.", "Within Curriculum, the document and map views are sections of the same page. Within Tools, Degree Evaluation, AI Assistant, and Course Reviews are separate subpages of Tools."]},
    {heading: "What each page is for", paragraphs: ["Home introduces OfCourses and provides shortcuts to the main pages. Curriculum contains cohort-specific documents and a map of course structure. Workspace stores course history, lets you plan a target semester, and displays checks. Tools contains Degree Evaluation, the AI Assistant, and Course Reviews. About Us contains project information and feedback guidance."]},
    {heading: "Other shared controls", paragraphs: ["The envelope opens site announcements and release notes. The account control opens sign-in and profile actions. Theme changes between light and dark appearance; the language control changes interface text; the device control selects the PC or mobile layout. The question-mark control opens the shared help entry, which prioritizes help for the current page and also links to the full guide.", "The envelope in the main navigation and the Messages control inside Course Reviews are separate: the first shows announcements for everyone, while the second shows account-specific Course Review notifications."]},
    {heading: "What happens after a refresh", paragraphs: ["In the same browser tab, the site restores the last main page and usually the last Tools subpage. A new tab or cleared browser session may not retain that navigation state. Saved course records and display preferences use their own local or cloud storage; unsaved preselection changes, form drafts, and open dialogs may not survive a refresh. Save or export important changes first."]},
  ]},
  {id: "workspace", category: "Workspace", title: "Workspace: record and plan courses", summary: "Use Course History, the preselection area, and the catalog to plan a semester.", related: ["getting-started", "degree", "ai-assistant"], sections: [
    {heading: "The three areas", paragraphs: ["Course History stores courses by semester; Pre-selected Courses is where you plan one target semester; the Course Catalog provides search, filters, and add actions. On phones, some areas become tabs or drawers, while their purpose stays the same."]},
    {heading: "Plan a semester", steps: ["Choose a target semester in the preselection area. The current semester is detected and shown by the page.", "Search the catalog or narrow it with available filters.", "Click “+” beside a course to add it. Use the matching remove action if you change your mind.", "Review conflict, credit, and course-group notices. The Recommend control adjusts catalog ordering based on your course history and can be turned off.", "Use the save control in the preselection area. When editing a saved semester, follow the page prompt to save changes or cancel editing."]},
    {heading: "Plans, import, export, and cloud sync", steps: ["Click Plans in Course History to open plan management.", "The local backup area can export a JSON file or select one to import. Review the preview, then choose merge, overwrite, or cancel. Overwrite replaces existing local records.", "After signing in, the cloud plans area lets you create, switch, rename, or manage plans. The modal shows current ownership, sync state, and unsynced changes."]},
    {heading: "Interface images", images: [
      {number: "03", filename: "wiki-05-workspace-overview-pc.png", caption: "PC Workspace: course history, preselection, and catalog"},
      {number: "04", filename: "wiki-06-workspace-overview-mobile.png", caption: "Mobile Workspace: catalog, history, and preselection drawer"},
      {number: "05", filename: "wiki-03-plan-management-pc.png", caption: "Plan management: local backup and cloud plan areas"},
    ]},
    {heading: "Where data is stored", paragraphs: ["Without a linked cloud plan, Workspace data stays in this browser. When signed in and linked to a cloud plan, changes sync according to the status shown in the app. Before switching browsers, devices, or clearing site data, confirm sync has completed or export a backup."]},
  ]},
  {id: "curriculum", category: "Curriculum", title: "Browse the curriculum", summary: "Open curriculum and teaching-plan documents for the current cohort, then search within them.", related: ["curriculum-map", "degree", "faq"], sections: [
    {heading: "Check the cohort version", paragraphs: ["The page uses the cohort version associated with the current account or plan; when signed out, it shows the default scheme. Course structure and graduation requirements may differ by cohort, so check the year in the page or document before relying on it."]},
    {heading: "Browse and search documents", steps: ["Use the tabs above the document area to switch among the curriculum, teaching plan, and other available materials.", "Search for a course, group, or keyword in the document search field. If other documents also contain matches, use the notice to switch to them.", "For a structural view of course relationships, open Curriculum Map and choose List, Tree, or Graph."]},
    {heading: "Interface image", images: [
      {number: "06", filename: "wiki-curriculum-docs-01-pc.png", caption: "Curriculum document tabs, search, and match navigation"},
    ]},
    {heading: "Use official documents for decisions", paragraphs: ["Site materials support browsing and understanding. For current eligibility, credit recognition, or policy, check the official files and notices from the college or academic-affairs office."]},
  ]},
  {id: "curriculum-map", category: "Curriculum", title: "Curriculum map", summary: "Browse course, group, and module structure with list, tree, and relationship views.", related: ["curriculum", "degree"], sections: [
    {heading: "Choose a view", paragraphs: ["List view follows the module, group, and course hierarchy. Tree view emphasizes hierarchy. Relationship view helps explore which groups contain a course or which courses are shared by selected groups. Each view follows the current cohort scheme."]},
    {heading: "Search and explore", steps: ["Use the view switcher above the map to select List, Tree, or Graph. Search for a course or group in List or Tree, then expand the levels you need.", "In List, the pin control keeps a key module or group from being automatically collapsed. The toolbar also has bulk expand, collapse, and reset controls.", "The course-display limit slider controls how many course nodes appear at once. Lower it if the map gets crowded or slow; raise it to inspect more courses.", "In Graph, choose Course to select a course and inspect its related groups, or choose Group to compare selected groups and find shared courses. Follow the current limits shown in the controls.", "On desktop, hover over graph nodes to see course or group names, module, and credit details."]},
    {heading: "Interface images", images: [
      {number: "07", filename: "wiki-curriculum-map-list-pc.png", caption: "PC map views and the view switcher"},
      {number: "08", filename: "wiki-curriculum-map-mobile.png", caption: "Map view switching and node browsing on mobile"},
    ]},
    {heading: "How to read the map", paragraphs: ["Relationships help you explore the structure; they are not an official eligibility or degree-audit result. Verify course requirements in the curriculum document for your cohort."]},
  ]},
  {id: "tools-overview", category: "Tools", title: "Tools: choose the right one", summary: "Degree Evaluation, the AI Assistant, and Course Reviews answer different questions.", related: ["degree", "ai-assistant", "course-reviews", "workspace"], sections: [
    {heading: "Choose by task", steps: ["To check progress against curriculum requirements, open Degree Evaluation and link your course records.", "To discuss future course choices using your history, open the AI Assistant, check its data source, and state your target semester and constraints.", "To learn about a class from other students, open Course Reviews and search by course or browse by initial. Sign-in is required to post."]},
    {heading: "Data is linked separately", paragraphs: ["Degree Evaluation and the AI Assistant both use course records, but each manages its own import or data-link state. Importing into one does not automatically link data to the other. Course Reviews is a separate community feature. Follow each page's current status and controls."]},
    {heading: "Interface image", images: [
      {number: "09", filename: "wiki-tools-overview-pc.png", caption: "Tools subpages and the navigation tutorial entry"},
    ]},
    {heading: "Use the navigation tutorial", paragraphs: ["The navigation tutorial button detects the current Tools subpage and prioritizes its walkthrough and Wiki topic. From the same dialog, you can also open the full site walkthrough or the complete Wiki."]},
  ]},
  {id: "degree", category: "Tools", title: "Degree Evaluation", summary: "Link course records to review progress and remaining requirements across evaluation tracks.", related: ["tools-overview", "workspace", "curriculum"], sections: [
    {heading: "Link your course records", steps: ["Open Tools → Degree Evaluation and choose the local-data import option to use a JSON export from Workspace, or choose a cloud plan.", "If you are signed out or have no cloud plan, the cloud action may fall back to Workspace data in this browser, as described by the page.", "Confirm the linked data is the one you intend to evaluate, then review the results. Re-link the latest data when your records change."]},
    {heading: "Interface image", images: [
      {number: "10", filename: "wiki-degree-source-pc.png", caption: "Degree data linking and a progress summary"},
    ]},
    {heading: "Read progress", paragraphs: ["The page calculates completion across tracks and modules using the current curriculum version. Some tracks allow you to choose a module or major combination manually. If results look unexpected, check your cohort, course history, credits, and group assignments."]},
    {heading: "What the result means", paragraphs: ["Evaluation is a planning aid and does not replace an official review. The college's curriculum and final audit determine graduation requirements and course recognition."]},
  ]},
  {id: "ai-assistant", category: "Tools", title: "AI course assistant", summary: "Discuss course choices using curriculum information and the course data linked to your session.", related: ["tools-overview", "workspace", "degree"], sections: [
    {heading: "What it can do", paragraphs: ["The assistant uses the site's curriculum and course information to help explain registration requirements, review course suggestions, and discuss semester plans. When course history is linked, you can ask about completed courses, a target semester, and your constraints. The model organizes and explains information; its answers are references only."]},
    {heading: "Ask a useful question", steps: ["Check the course-data panel above the composer to see which source and range are active. Use its controls to switch or upload data when available.", "Include your cohort, target semester, courses already taken or planned, and constraints such as credits, schedule, or subject areas.", "Choose from the currently available models above the input. Follow the live status and quota notice beside the control.", "Break a complex question into smaller steps: discuss candidate courses first, then ask why a course fits or what requirements to verify. Focus on one goal and add constraints when needed.", "Press Enter to send and Shift+Enter for a line break. Export important answers as txt and compare them with the curriculum or official notices."]},
    {heading: "Terms, privacy, and limitations", paragraphs: ["Read the Terms of Use before chatting. The terms explain data handling and quota rules, which can change by release; follow the text currently shown in the app. Avoid unnecessary sensitive details. Verify course availability, eligibility, and graduation requirements with official sources."]},
    {heading: "Interface image", images: [
      {number: "11", filename: "wiki-ai-assistant-pc.png", caption: "AI data source, model status, and composer"},
    ]},
  ]},
  {id: "course-reviews", category: "Tools", title: "Course Reviews", summary: "Search courses, read student posts, and publish or manage your own reviews.", related: ["tools-overview", "faq"], sections: [
    {heading: "Find a course and its reviews", steps: ["Enter a course name in the search field and choose a matching result.", "If you do not know the exact name, browse using the available initial index.", "Browse latest or popular posts. When search or filters are active, follow the page controls to clear them and return to the general list.", "Open the rules panel to review posting standards and interaction details."]},
    {heading: "Interface images", images: [
      {number: "12", filename: "wiki-course-reviews-pc.png", caption: "Course search, hot list, and review cards"},
      {number: "13", filename: "wiki-course-reviews-mobile.png", caption: "Search, posting entry, and review cards on mobile"},
    ]},
    {heading: "Post and manage reviews", paragraphs: ["After signing in, select “Write a review” and follow the form to choose a course, enter your review, and submit. Write from your actual experience and avoid exposing sensitive information about yourself or others. My Reviews lists and manages your posts; Inbox shows relevant site messages."]},
  ]},
  {id: "faq", category: "FAQ", title: "Frequently asked questions", summary: "Check page state, device mode, and data sources when something looks unexpected.", related: ["getting-started", "workspace", "curriculum", "ai-assistant"], sections: [
    {heading: "The old page or version appears after refresh", paragraphs: ["The app tries to restore your last page and some browser preferences. If the site reports a newer version, follow its refresh prompt. If it still looks old, make sure local edits are saved before reloading the page."]},
    {heading: "Data is missing on another device", paragraphs: ["Local browser data does not sync by itself. On the original device, confirm cloud sync has completed. If there is no linked cloud plan, export JSON from Plans and import it on the other device."]},
    {heading: "Degree Evaluation or AI cannot see my courses", paragraphs: ["Workspace, Degree Evaluation, and the AI Assistant manage their course-data links separately. Open each tool and check its own data panel and import status."]},
    {heading: "A phone is showing the desktop layout", paragraphs: ["A mobile browser's desktop-site mode can make the site detect a wide-screen layout. When the site detects a mismatch, choose the suggested device mode in the prompt, or change it manually in Settings."]},
  ]},
  {id: "workspace-planning", category: "Workspace", title: "Choose a semester and save courses", summary: "Select a target semester, build a preselection, and save or revise a course record.", related: ["workspace", "workspace-search", "workspace-validation", "workspace-data"], sections: [
    {heading: "Choose the target semester", paragraphs: ["The current semester shown near the top of Workspace is an automatic date and cohort reference. The target semester is the semester selected in Course Selection; courses you add and save are recorded under that target. These two semesters can differ."], steps: ["Open Workspace and find the semester selector in Course Selection. On a phone, open the Preselection drawer first. Choose the semester you want to plan and check the selected label before adding courses.", "Search the Catalog, check a course's name and code, and select the plus button. The course appears in Course Selection. This changes the unsaved preselection only; it does not yet add the course to Course History.", "Add or remove courses as needed. Search and filter settings affect only the Catalog view; courses already in Course Selection remain there."]},
    {heading: "Review and save a new plan", paragraphs: ["Before saving, check the target semester, every course, the total course count, credits, and any red errors or amber notices. A normal save writes the plan to Course History; it does not submit an enrollment request to the university."], steps: ["Select Save to History in Course Selection. If the save succeeds, the courses appear on the matching semester card and the preselection clears.", "Open Course History and verify the semester, course count, and credit total. If a warning or confirmation appears, read it before continuing."]},
    {heading: "Edit a saved semester", paragraphs: ["Use the pencil action on a semester card to load that semester into Course Selection. Changes remain pending until you save them. Removing an existing course during editing is only a pending removal; save to apply it, or cancel editing to discard the changes."], steps: ["Choose the pencil on the semester you want to revise. Confirm that the editing label names the intended semester.", "Add courses or remove existing ones, then save to update that same semester. To discard all pending edits, choose Cancel Editing and confirm.", "If you switch to editing another semester while changes are pending, choose whether to save, discard, or cancel the switch."]},
    {heading: "Clear preselection or clear history", paragraphs: ["Clear in Course Selection removes only the current unsaved preselection. Clear beside Course History removes all saved semesters and custom courses after confirmation; this cannot be undone. Export a JSON backup in Plans before clearing saved history."]},
  ]},
  {id: "workspace-search", category: "Workspace", title: "Search, filter, and browse recommendations", summary: "Find courses by name or code, combine filters, and understand recommendation ordering.", related: ["workspace", "workspace-planning", "curriculum-map"], sections: [
    {heading: "Search by name or course code", paragraphs: ["Search and filters change which courses are visible in the Catalog. They do not remove saved history or courses already in Course Selection."], steps: ["Enter part of a course name or code in the Catalog search field. The list narrows as you type. If nothing matches, shorten or clear the query.", "Check the course name and code in the result before selecting the plus button. A name alone may not distinguish similarly named courses."]},
    {heading: "Combine filters", paragraphs: ["Every active condition applies together with the search query, so the result count can be smaller than expected. On mobile, open Search and Filters, adjust the conditions, then select Done; closing the panel does not clear them."], steps: ["Use Group or Category to narrow by a course group or category I, II, or III.", "Use Recommended Semester to show courses tagged for a semester in the site's catalog. This is reference data and does not guarantee the course will actually run in that semester.", "Choose a Module before filtering by subgroup A or B. Clear unneeded conditions, or restore them to Not set, when the list is unexpectedly empty."]},
    {heading: "How recommendations affect ordering", paragraphs: ["When Recommend is on and no search or filter is active, the Catalog may reorder courses using saved course history, the selected target semester, and course relationships. This is a browsing aid, not a course-quality ranking or an eligibility decision. Search and filters take priority while active; clearing them restores recommendation ordering."]},
    {heading: "Course details and adding a result", paragraphs: ["Course rows may show the name, code, credits, category, semester, module, or group. Select a course name or its details control to see available descriptions and relationship information. Selecting the plus button adds the course to the current preselection; see Choose a semester and save courses for the complete workflow."]},
  ]},
  {id: "workspace-validation", category: "Workspace", title: "Credits, prerequisites, and diagnostics", summary: "Read blocking errors, review warnings, and inspect checks across saved semesters.", related: ["workspace", "workspace-planning", "curriculum", "degree"], sections: [
    {heading: "Read checks before saving", paragraphs: ["Workspace checks the current preselection against the selected cohort's course data. Preselection notices concern the target semester; the diagnostics area under Course History can review saved records across semesters. These checks help you spot possible issues but are not an enrollment or graduation audit."], steps: ["Expand or open a notice and read which course, semester, and rule it names. Recheck it after editing the course list.", "A red error usually blocks a normal save. If the page offers Save Anyway, it bypasses the Workspace check only; it does not request an exception from the university or fix the underlying data.", "Amber or yellow notices usually ask you to review a prerequisite, course relationship, or group condition. They may not block saving, but should not be ignored without checking the relevant curriculum and course details."]},
    {heading: "Credit thresholds and semester checks", paragraphs: ["The current Workspace checks use cohort-dependent credit limits: 23 credits for first-year students, 27 for second-year students, and 30 for third- and fourth-year students. The minimum is 6 credits in ordinary fall and spring semesters and 0 for summer or pre-semester terms. These are application checks; verify your actual requirements against the curriculum version for your cohort."]},
    {heading: "Read Course History diagnostics", paragraphs: ["The number beside Diagnostics counts currently detected errors and notices. Expand the area to see the related semesters and descriptions. A dismiss control hides that notice in this browser; it does not remove courses or resolve the issue, and there may not be a separate restore control."], steps: ["Open the semester named in a diagnostic and choose its pencil action to review the record.", "Correct the course or credit entry and save. Reopen Diagnostics to see whether the issue has cleared.", "If a notice concerns official requirements or a cross-module rule, compare it with the current curriculum document or ask the college for clarification."]},
    {heading: "Prerequisites, exclusions, and course groups", paragraphs: ["A prerequisite is a course relationship recorded by the site's data; an exclusion may indicate that two courses cannot both count or may be alternatives; a choose-one group limits how courses are counted. The app can only check the relationships encoded in its current data. Recommended semester is a reference tag, not proof of actual offering or eligibility."]},
  ]},
  {id: "workspace-custom-courses", category: "Workspace", title: "Add a custom course", summary: "Record a course missing from the Catalog and understand how custom entries are stored.", related: ["workspace", "workspace-planning", "workspace-data", "degree"], sections: [
    {heading: "When to use a custom course", paragraphs: ["Use Custom Courses in Course Selection when the Catalog does not contain an item you need to record. A custom entry helps with personal planning and totals; it does not become an official Catalog course and does not automatically receive a course code, group, prerequisite, or curriculum relationship."], steps: ["Open Workspace and find Custom Courses near the bottom of Course Selection. On a phone, open the Preselection drawer and scroll within it.", "Enter a course name and credits, choose an available property if needed, and select Add. The entry appears in the current target semester's preselection.", "Review the entry in the list. Use its remove action before saving if the name or credit value is wrong."]},
    {heading: "Save and back up custom entries", paragraphs: ["A custom course becomes part of the saved semester when you save the preselection. It is included in the Workspace JSON export and in a cloud plan. If you clear all history or overwrite local data with a JSON file that does not contain it, the entry can be lost."], steps: ["After adding it, check its target semester and credits, then save the plan to Course History.", "Open Plans and export a JSON backup if you need to move the record to another browser or device."]},
    {heading: "How tools treat custom courses", paragraphs: ["Custom entries may contribute to credit totals, but they do not contain the same course-group metadata as Catalog entries. Degree Evaluation or recommendation tools may therefore be unable to count them toward a specific module or requirement. Verify official recognition with the college."]},
  ]},
  {id: "workspace-data", category: "Accounts & data", title: "Local backups and cloud plans", summary: "Distinguish browser data, JSON backups, and account cloud plans; then export, import, or switch safely.", related: ["accounts", "workspace", "workspace-planning", "faq"], sections: [
    {heading: "Three places course records can live", paragraphs: ["Workspace records are stored in the current browser unless you sign in and link a cloud plan. A JSON file is a portable backup you download and keep yourself. A cloud plan is stored with your account and can sync across devices when the page reports that synchronization is complete. These are separate storage locations."]},
    {heading: "Export and import a JSON backup", steps: ["Open Plans beside Course History and find Local Backup (JSON file). Select Export to File to download the current history and custom courses.", "To restore, select Import from File and choose a JSON file exported by OfCourses. Review the preview before writing it into the browser.", "Merge adds missing terms and combines matching terms, removing duplicate courses. Overwrite replaces the current local history and custom courses with the file. Cancel leaves the current browser data unchanged.", "If you are unsure, cancel and export a backup of the current state first. A university enrollment file is not an OfCourses JSON backup and cannot be imported here."]},
    {heading: "Use cloud plans", paragraphs: ["Cloud plans require an account sign-in. Plans can be created, renamed, selected, or deleted from the plan manager. Switching plans changes which course history Workspace displays; the page may save current edits before switching. Read the current plan name and synchronization status before choosing another plan."], steps: ["Sign in and open Plans. Confirm the current plan and whether it has unsynchronized changes.", "Choose or create a plan, then wait for the status to report that syncing has completed before using another device.", "If the page reports a conflict or unsaved changes, follow its prompt to resolve them before switching or refreshing."]},
    {heading: "Moving data to another browser", paragraphs: ["Local browser storage does not move automatically to another device. Use a cloud plan and confirm sync, or export JSON on the original device and import it on the new one. Do not clear browser data until you have verified a backup or a completed cloud sync."]},
  ]},
  {id: "accounts", category: "Accounts & data", title: "Register, sign in, and manage your profile", summary: "Verify a Tsinghua email address, edit your nickname and cohort, and understand sign-out behavior.", related: ["workspace-data", "settings", "course-reviews", "curriculum"], sections: [
    {heading: "Create an account or sign in", paragraphs: ["An account is needed for cloud plans and features such as publishing Course Reviews. Local Workspace planning remains available without signing in."], steps: ["Select Sign in or the account control in the navigation, then choose Register in the authentication dialog.", "Enter your Tsinghua email name and password, then follow the verification email instructions. Use the same email to sign in later.", "If you forget your password, use the reset link in the dialog and complete the email verification flow."]},
    {heading: "Edit your nickname and cohort", paragraphs: ["After signing in, open the account menu from the navigation. You can change your display nickname and check the cohort associated with your account. Nicknames are limited to 10 characters."], steps: ["Choose the nickname field, enter a name within the limit, and save it.", "Check the cohort or year setting. Automatic detection uses recognizable information in the account email; you can select a listed cohort manually if needed.", "Changing the cohort may reload curriculum and course data. After the page returns, verify the year shown in Curriculum and confirm it matches your entry year."]},
    {heading: "What happens to local data when you sign out", paragraphs: ["Signing out removes access to account-only cloud features, but it does not itself erase the Workspace data stored in this browser. The browser's local plan remains available here. To avoid confusion, check whether you are editing the local plan or a cloud plan before making changes."]},
    {heading: "Protect your account", paragraphs: ["Do not share your password or email verification code. Exported JSON files may include course history and custom entries; keep them private. If account behavior differs from the on-screen instructions, check the current notice or contact the site owner using the About page."]},
  ]},
  {id: "settings", category: "Settings & display", title: "Language, theme, and device mode", summary: "Change the interface language, color theme, and PC or mobile layout, and handle version notices.", related: ["accounts", "help-system", "faq"], sections: [
    {heading: "Find display settings", paragraphs: ["On PC, language, theme, and device-mode controls appear in the top navigation. On a phone, open the gear in the top bar to see the settings drawer. These preferences are saved in this browser."], steps: ["Select the language control to switch between Chinese and English. Most interface labels update immediately; course source names and official documents may remain in their original language.", "Select the theme control to switch between Light and Dark. Refreshing the page should keep the theme chosen in this browser.", "Choose PC or Mobile layout when you want a different page arrangement. A phone browser in desktop-site mode may still be detected as a phone; device detection and the selected page layout are separate states."]},
    {heading: "Respond to a device-mode prompt", paragraphs: ["On first use, the site may detect that the physical device and the saved page mode differ and show a prompt. Choose the suggested layout or keep the current mode to close it. You can change the choice later in Settings."]},
    {heading: "Refresh after a version update", paragraphs: ["The page periodically compares the version loaded in this browser with the server version. If a newer version is available, a notice offers a refresh action. Before refreshing, save any unsaved Workspace changes and confirm cloud sync has completed; unsent forms or drafts may be lost."]},
  ]},
  {id: "help-system", category: "Tutorials & help", title: "Choose between a walkthrough and the Wiki", summary: "Use the shared help entry for the current page, a quick start, or detailed instructions.", related: ["getting-started", "workspace", "curriculum", "tools-overview", "faq"], sections: [
    {heading: "One help entry for the site", paragraphs: ["Select the question-mark control in the navigation to open the shared tutorial entry. It detects the current page and prioritizes its short interactive walkthrough and matching Wiki topic. The same dialog also links to the site-wide quick start and full Wiki."]},
    {heading: "Use an interactive walkthrough while you work", paragraphs: ["The walkthrough highlights one area at a time and places a short card near it. Select Next to continue; the site may switch pages or Tools subpages when the next target is there. Close the card or end the walkthrough to stop. You can reopen it from the question-mark control."]},
    {heading: "Use the Wiki for complete steps", paragraphs: ["The Wiki explains where a control is, what to do, what changes afterward, and what a status means. Use the topic list or search field to find another feature. Select an image to view it at full size; use the left and right arrow keys to browse images and Escape to close."]},
  ]},
  {id: "messages", category: "Messages & updates", title: "Site announcements and version updates", summary: "Read site-wide announcements, understand local read markers, and refresh safely when a new version is available.", related: ["settings", "course-reviews", "faq"], sections: [
    {heading: "Open site-wide messages", paragraphs: ["The envelope in the navigation opens Site Messages for announcements and website updates. This is separate from the personal Inbox on the Course Reviews page. The badge counts messages not marked as read in this browser."], steps: ["Select the envelope to open the message panel. Select a title to expand its content; opening a message marks it as read.", "Select Mark all read to mark the listed messages as read at once. This changes only local read markers; it does not delete the announcements.", "Read markers are stored in this browser. Clearing site data or using another browser may reset them, while the announcement list itself comes from the site."]},
    {heading: "Handle a new-version notice", paragraphs: ["The site checks for a newer server version when it opens and periodically while it is active. If the loaded version is old, a notice offers a refresh action. Before refreshing, save course edits and wait for cloud sync to finish."]},
    {heading: "Course Review messages use another inbox", paragraphs: ["The Messages control inside Course Reviews opens account-specific notifications about review status and other account events. Sign-in may be required. Its read state and actions are separate from Site Messages."]},
  ]},
  {id: "about", category: "About & feedback", title: "About the project and send feedback", summary: "Read the project information and use the listed channels to report an issue or suggest a change.", related: ["help-system", "faq"], sections: [
    {heading: "What the About page contains", paragraphs: ["About Us introduces the site and its development and provides feedback guidance. External links may open public articles or feedback documents in another browser tab."]},
    {heading: "Prepare a useful report", paragraphs: ["When describing a problem, include the page, device mode, steps that led to it, the message shown, and what you expected to happen. For a curriculum or course-data issue, include the cohort version, course name or code, and document section if known."], steps: ["Use the feedback link or contact channel shown on the About page. Follow the instructions there; feedback may be handled in an external form rather than inside OfCourses.", "Before sharing a screenshot, hide personal information such as email addresses, verification codes, access tokens, and private course notes.", "For enrollment, credit recognition, or graduation decisions, confirm the rule with the college or academic-affairs office; a feedback report does not replace an official decision."]},
  ]},
];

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

const GUIDE_EN_IMAGE_SECTION_DESTINATIONS: Partial<Record<GuideId, Record<number, number>>> = {
  "getting-started": {1: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1},
  curriculum: {0: 2},
  "curriculum-map": {0: 2, 1: 2, 3: 2},
  "tools-overview": {0: 2},
  degree: {0: 1},
  "ai-assistant": {0: 3},
  "course-reviews": {0: 1, 2: 1, 4: 2, 5: 2, 6: 2},
};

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

  const sections: GuideSection[] = englishArticle.sections.map((section) => {
    const blocks: GuideBlock[] = sectionBlocks(section).filter((block) => block.type !== "image");
    return {heading: section.heading, blocks};
  });
  chineseArticle.sections.forEach((sourceSection, sourceIndex) => {
    const destinationMap = GUIDE_EN_IMAGE_SECTION_DESTINATIONS[chineseArticle.id];
    const destinationIndex = destinationMap?.[sourceIndex] ?? Math.min(sourceIndex, sections.length - 1);
    if (destinationIndex < 0) return;
    const destination = sections[destinationIndex];
    for (const block of sectionBlocks(sourceSection)) {
      if (block.type === "image") destination.blocks = [...(destination.blocks ?? []), block];
    }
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

function articleSearchText(article: GuideArticle): string {
  return [article.title, article.summary, article.category, ...article.sections.flatMap((section) => [
    section.heading,
    ...sectionBlocks(section).map((block) => block.type === "image"
      ? `${block.image.number} ${block.image.filename} ${block.image.caption}`
      : [block.text, ...Object.values(block.deviceText ?? {})].join(" ")),
  ])].join(" ").toLocaleLowerCase();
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
      ? (device === "pc" ? "在页面顶部导航栏找到语言、主题和设备模式控件。" : "点顶部栏右侧的齿轮打开设置抽屉。")
      : (device === "pc" ? "Find the language, theme, and device controls in the top navigation." : "Tap the gear at the top right to open Settings.");
  }
  if (id === "accounts") {
    return zh
      ? (device === "pc" ? "在页面顶部点击“登录 / 注册”或账号按钮。" : "点顶部栏中的“登录”或账号头像。")
      : (device === "pc" ? "Select Sign in / Sign up or the account control in the top navigation." : "Tap Sign in or the account avatar in the top bar.");
  }
  if (id === "messages") {
    return zh
      ? (device === "pc" ? "点击页面顶部导航栏左侧的信封图标。" : "点顶部栏中的信封图标。")
      : (device === "pc" ? "Select the envelope icon in the top navigation." : "Tap the envelope icon in the top bar.");
  }
  if (id === "help-system") {
    return zh
      ? (device === "pc" ? "点击页面顶部导航栏右侧的“？”按钮。" : "点顶部栏中的“？”按钮。")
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

function GuideImageVisual({guideImage, imagePath, crop, onError}: {guideImage: GuideImage; imagePath: string; crop: boolean; onError?: () => void}) {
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

  if (!dimensions) return <img src={imagePath} alt={guideImage.alt ?? guideImage.caption} onError={onError} className="mx-auto block h-auto w-auto max-h-[72vh] max-w-full object-contain" />;

  const view = crop && focus?.crop
    ? {x: dimensions.width * focus.crop.x / 100, y: dimensions.height * focus.crop.y / 100, width: dimensions.width * focus.crop.width / 100, height: dimensions.height * focus.crop.height / 100}
    : {x: 0, y: 0, width: dimensions.width, height: dimensions.height};
  const rect = (box: GuideFocusRect) => ({x: dimensions.width * box.x / 100, y: dimensions.height * box.y / 100, width: dimensions.width * box.width / 100, height: dimensions.height * box.height / 100});

  return (
    <svg aria-hidden="true" focusable="false" viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} preserveAspectRatio="xMidYMid meet" style={{aspectRatio: `${view.width} / ${view.height}`}} className="mx-auto block h-auto w-full max-h-[72vh] max-w-full">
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
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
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
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return articles;
    return articles.filter((article) => articleSearchText(article).includes(normalized));
  }, [articles, query]);

  useEffect(() => {
    if (!active) return;
    const wanted = initialSection as GuideId;
    if (articles.some((article) => article.id === wanted)) setSelectedId(wanted);
    else setSelectedId("getting-started");
  }, [active, initialSection, articles]);

  const chooseArticle = (id: GuideId) => {
    setLightboxIndex(null);
    setSelectedId(id);
    onSectionChange(id);
    window.history.replaceState(null, "", `#guide/${id}`);
  };

  useEffect(() => {
    if (!isLightboxOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxIndex(null);
      if (event.key === "ArrowRight") setLightboxIndex((index) => index === null ? index : (index + 1) % screenshotCount);
      if (event.key === "ArrowLeft") setLightboxIndex((index) => index === null ? index : (index - 1 + screenshotCount) % screenshotCount);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isLightboxOpen, screenshotCount]);

  const surface = isDark ? "border-white/10 bg-[#171720] text-white/90" : "border-gray-200 bg-white text-gray-800";
  const muted = isDark ? "text-white/55" : "text-gray-500";
  const selectedCls = isDark ? "bg-white/10 text-white" : "bg-violet-50 text-violet-700";

  const renderBlocks = (blocks: GuideBlock[], device: GuideDevice): ReactNode[] => {
    const nodes: ReactNode[] = [];
    let stepNumber = 0;
    let index = 0;
    while (index < blocks.length) {
      const block = blocks[index];
      if (block.type === "step") {
        const start = stepNumber + 1;
        const items: {text: string; number: number}[] = [];
        while (index < blocks.length && blocks[index].type === "step") {
          const step = blocks[index];
          if (step.type !== "step") break;
          stepNumber += 1;
          items.push({text: blockText(step, device), number: stepNumber});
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
        nodes.push(<p key={`paragraph-${index}`} className={`mb-2 max-w-4xl text-sm leading-7 ${muted}`}>{blockText(block, device)}</p>);
      } else if (block.type === "subheading") {
        nodes.push(<h4 key={`subheading-${index}`} className="mb-2 mt-5 text-sm font-semibold">{blockText(block, device)}</h4>);
      } else if (block.type === "callout") {
        nodes.push(
          <aside key={`callout-${index}`} className={`my-3 max-w-4xl rounded-lg border-l-4 px-4 py-3 text-sm leading-6 ${isDark ? "border-sky-400 bg-sky-400/10 text-white/75" : "border-sky-500 bg-sky-50 text-slate-700"}`}>
            {block.title && <strong className="mb-1 block">{block.title}</strong>}
            <span>{blockText(block, device)}</span>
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

  return (
    <main className={`flex min-h-0 flex-1 flex-col overflow-hidden ${isDark ? "bg-[#0e0e14]" : "bg-gray-50"}`}>
      <header className={`shrink-0 border-b px-4 py-4 sm:px-7 ${isDark ? "border-white/10" : "border-gray-200"}`}>
        <div className="mx-auto w-full max-w-7xl">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-violet-500">OfCourses · Wiki</div>
          <h1 className="mt-1 text-xl font-semibold">{zh ? "使用指南" : "User guide"}</h1>
          <p className={`mt-1 text-sm ${muted}`}>{zh ? "按功能查阅完整操作说明；导航栏教程入口会优先跳到当前页面主题。" : "Browse complete instructions by feature; the navigation tutorial opens the current page topic first."}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={`text-xs font-medium ${muted}`}>{zh ? "教程设备" : "Guide device"}</span>
            <div role="group" aria-label={zh ? "切换教程设备版本" : "Choose guide device"} className={`inline-flex rounded-lg border p-1 ${isDark ? "border-white/10 bg-black/10" : "border-gray-200 bg-gray-50"}`}>
              {([
                ["follow", zh ? "跟随设备" : "Follow device"],
                ["pc", zh ? "PC 教程" : "PC guide"],
                ["mobile", zh ? "手机教程" : "Mobile guide"],
              ] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={tutorialVersion === value} onClick={() => setTutorialVersion(value)} className={`rounded-md px-2.5 py-1.5 text-xs transition-colors ${tutorialVersion === value ? (isDark ? "bg-white/15 text-white" : "bg-white text-violet-700 shadow-sm") : (isDark ? "text-white/55 hover:text-white/80" : "text-gray-500 hover:text-gray-800")}`}>
                  {label}
                </button>
              ))}
            </div>
            <span className={`text-xs ${muted}`}>{zh ? `当前显示：${guideDevice === "mobile" ? "手机" : "PC"} 教程` : `Showing: ${guideDevice === "mobile" ? "mobile" : "PC"} guide`}</span>
          </div>
        </div>
      </header>
      <div className={`mx-auto flex min-h-0 w-full max-w-7xl flex-1 gap-4 overflow-hidden p-3 sm:gap-6 sm:p-6 ${mobile ? "flex-col" : "flex-row"}`}>
        <aside className={`${mobile ? "max-h-[38%] shrink-0" : "w-64 shrink-0"} flex flex-col overflow-hidden rounded-xl border ${surface}`}>
          <label className={`m-3 flex items-center gap-2 rounded-lg border px-3 py-2 ${isDark ? "border-white/10 bg-black/10" : "border-gray-200 bg-gray-50"}`}>
            <span className={muted} aria-hidden="true">⌕</span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={zh ? "搜索指南" : "Search the guide"} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400" />
          </label>
          <nav className={`flex-1 overflow-y-auto px-2 pb-2 ${mobile ? "grid grid-cols-2 gap-1" : "space-y-1"}`} aria-label={zh ? "指南主题" : "Guide topics"}>
            {filtered.map((article) => (
              <button key={article.id} onClick={() => chooseArticle(article.id)} className={`w-full rounded-lg px-3 py-2 text-left transition-colors ${selectedId === article.id ? selectedCls : (isDark ? "text-white/65 hover:bg-white/5" : "text-gray-600 hover:bg-gray-50")}`}>
                {!mobile && <span className={`block text-[10px] ${muted}`}>{article.category}</span>}
                <span className="block truncate text-sm">{article.title}</span>
              </button>
            ))}
            {filtered.length === 0 && <p className={`col-span-2 px-3 py-4 text-xs ${muted}`}>{zh ? "没有找到相关主题。" : "No topics found."}</p>}
          </nav>
        </aside>
        <article key={selected.id} className={`min-h-0 flex-1 overflow-y-auto rounded-xl border p-4 sm:p-7 ${surface}`}>
          <div className="mb-2 text-xs font-medium text-violet-500">{selected.category}</div>
          <h2 className="text-xl font-semibold sm:text-2xl">{selected.title}</h2>
          <p className={`mt-2 border-b pb-5 text-sm leading-relaxed ${muted} ${isDark ? "border-white/10" : "border-gray-100"}`}>{selected.summary}</p>
          {guideEntryText(selected.id, guideDevice, zh) && (
            <aside className={`mt-4 max-w-4xl rounded-lg border-l-4 px-4 py-3 text-sm leading-6 ${isDark ? "border-violet-400 bg-violet-400/10 text-white/75" : "border-violet-500 bg-violet-50 text-slate-700"}`}>
              <strong className="mb-1 block text-xs font-semibold">{zh ? "从这里开始" : "Start here"}</strong>
              <span>{guideEntryText(selected.id, guideDevice, zh)}</span>
            </aside>
          )}
          <div className="space-y-7 py-5">
            {selected.sections.map((section) => (
              <section key={section.heading}>
                <h3 className="mb-2 text-base font-semibold">{section.heading}</h3>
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
      </div>
      {lightboxImage && lightboxIndex !== null && (
        <div className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/90 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label={lightboxImage.caption} onClick={() => setLightboxIndex(null)}>
          <button type="button" onClick={() => setLightboxIndex(null)} aria-label={zh ? "关闭图片" : "Close image"} className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-2xl text-white transition-colors hover:bg-white/20">×</button>
          {screenshots.length > 1 && <button type="button" onClick={(event) => {event.stopPropagation(); setLightboxIndex((index) => index === null ? index : (index - 1 + screenshots.length) % screenshots.length);}} aria-label={zh ? "上一张" : "Previous image"} className="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 sm:left-5">‹</button>}
          <figure className="flex max-h-full max-w-full flex-col items-center gap-3" onClick={(event) => event.stopPropagation()}>
            <GuideImageVisual guideImage={lightboxImage} imagePath={lightboxImage.src ?? `/wiki/${lightboxImage.filename}`} crop={false} />
            <figcaption className="text-center text-sm text-white/85">{lightboxImage.number} · {lightboxImage.caption}<span className="mt-1 block text-xs text-white/50">{lightboxIndex + 1} / {screenshots.length}</span></figcaption>
          </figure>
          {screenshots.length > 1 && <button type="button" onClick={(event) => {event.stopPropagation(); setLightboxIndex((index) => index === null ? index : (index + 1) % screenshots.length);}} aria-label={zh ? "下一张" : "Next image"} className="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20 sm:right-5">›</button>}
        </div>
      )}
    </main>
  );
}
