/**
 * 方案管理浮窗（2026-11-14 重构）
 *
 * 由工作台历史记录栏「方案管理」按钮打开，固定尺寸（PC 680×560 / 移动端近全屏底部抽屉）。
 * 内容分两段：
 *   1. 云端方案（区分同步状态）：当前归属 + 列表（切换/重命名/删除）+ 「存当前为方案」
 *   2. 本地备份（靠下对齐）：导出 + 导入（文件选择后在本浮窗内预览并确认合并/覆盖）
 * 颜色规范：蓝底蓝字（推荐 ON 同款）/ 紫底另色字（「已规划」同款）/ 默认灰（「清除」同款）。
 * 首次绑定选择弹窗与乐观锁冲突弹窗也由本组件渲染。
 */

import {useEffect, useRef, useState} from "react";
import {useLocale} from "../i18n/LocaleContext";
import {useAppTheme} from "../theme/ThemeContext";
import {useAccount, type SyncState} from "./AccountContext";
import {AccountError, fetchCloudPlanBackup, saveScheme} from "../api/account";
import {AccountButton} from "./AccountButton";

interface Props {
    open: boolean;
    onClose: () => void;
    onExport: () => void;
    mobile: boolean;
    /* 导入链路（状态与文件句柄由 Workspace 持有，本浮窗内展示） */
    importPreview: string | null;
    hasPending: boolean;
    onPickFile: () => void;
    onConfirmMerge: () => void;
    onConfirmOverwrite: () => void;
    onCancelImport: () => void;
}

const syncLabel = (state: SyncState, lastSyncTs: number | null, zh: boolean): {text: string; tone: "ok" | "warn" | "muted"} => {
    switch (state) {
        case "syncing": return {text: zh ? "云同步中…" : "Syncing…", tone: "ok"};
        case "saved": {
            const t = lastSyncTs ? new Date(lastSyncTs).toLocaleTimeString(zh ? "zh-CN" : "en-US", {hour: "2-digit", minute: "2-digit"}) : "";
            return {text: zh ? `已同步 ${t}` : `Synced ${t}`, tone: "ok"};
        }
        case "conflict": return {text: zh ? "发现冲突" : "Conflict", tone: "warn"};
        case "error": return {text: zh ? "同步失败，将重试" : "Sync failed, retrying", tone: "warn"};
        case "idle": return {text: zh ? "自动同步已开启" : "Auto-sync on", tone: "ok"};
        default: return {text: zh ? "未开启云同步" : "Cloud sync off", tone: "muted"};
    }
};

export const SchemeManageModal = ({open, onClose, onExport, mobile, importPreview, hasPending, onPickFile, onConfirmMerge, onConfirmOverwrite, onCancelImport}: Props) => {
    const {locale} = useLocale();
    const {theme} = useAppTheme();
    const isDark = theme === "dark";
    const {
        user, authReady, schemes, currentSchemeId, currentSchemeName, syncState, lastSyncTs,
        conflictServerTs, pendingPick, dismissPick, pickScheme, createScheme, duplicateScheme, removeScheme, rename,
        resolveConflict, dirtyHistory, cloudConsent, cloudConsentLoading, cloudConsentError,
        acceptCloudConsent, refreshCloudConsent, withdrawCloudConsent, syncCurrentSchemeNow, refreshSchemes,
    } = useAccount();
    const zh = locale === "zh";
    const [newName, setNewName] = useState("");
    const [creating, setCreating] = useState(false);
    const [duplicatingId, setDuplicatingId] = useState<number | null>(null);
    const [actionErr, setActionErr] = useState("");
    const [renamingId, setRenamingId] = useState<number | null>(null);
    const [renameVal, setRenameVal] = useState("");
    const [consentChecked, setConsentChecked] = useState(false);
    const [consentWorking, setConsentWorking] = useState(false);
    const [withdrawMode, setWithdrawMode] = useState(false);
    const [withdrawChecked, setWithdrawChecked] = useState(false);
    const [backupFingerprint, setBackupFingerprint] = useState<string | null>(null);
    const [backupPlanCount, setBackupPlanCount] = useState(0);
    const [withdrawWorking, setWithdrawWorking] = useState(false);
    const [restoreWorking, setRestoreWorking] = useState(false);
    const [restoreNotice, setRestoreNotice] = useState("");
    const restoreInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setConsentChecked(false);
        setWithdrawMode(false);
        setWithdrawChecked(false);
        setBackupFingerprint(null);
        setBackupPlanCount(0);
        setActionErr("");
    }, [user?.email, cloudConsent?.required_version, cloudConsent?.accepted]);

    const handleCreate = async () => {
        if (!newName.trim() || creating) return;
        setCreating(true);
        setActionErr("");
        try {
            await createScheme(newName.trim());
            setNewName("");
        } catch (e) {
            setActionErr(e instanceof AccountError && e.detail === "name_taken"
                ? (zh ? "方案名已被使用，换一个名字" : "Plan name already in use")
                : (zh ? "创建失败，请重试" : "Failed to create, retry"));
        } finally {
            setCreating(false);
        }
    };

    const handleDuplicate = async (id: number) => {
        if (duplicatingId !== null) return;
        setDuplicatingId(id);
        setActionErr("");
        try {
            await duplicateScheme(id);
        } catch (e) {
            setActionErr(e instanceof AccountError && e.detail === "name_taken"
                ? (zh ? "副本命名冲突，请重试" : "Duplicate name conflict, retry")
                : (zh ? "复制失败，请重试" : "Failed to duplicate, retry"));
        } finally {
            setDuplicatingId(null);
        }
    };

    const handleAcceptConsent = async () => {
        if (!consentChecked || consentWorking) return;
        setConsentWorking(true);
        setActionErr("");
        try {
            await acceptCloudConsent();
            setConsentChecked(false);
        } catch {
            setActionErr(zh ? "暂时无法启用云端方案，请检查网络后重试。" : "Could not enable cloud plans. Check your connection and retry.");
        } finally {
            setConsentWorking(false);
        }
    };

    const handleExportCloudBackup = async () => {
        setActionErr("");
        setBackupFingerprint(null);
        setBackupPlanCount(0);
        try {
            await syncCurrentSchemeNow();
            const bundle = await fetchCloudPlanBackup();
            const blob = new Blob([JSON.stringify(bundle, null, 2)], {type: "application/json;charset=utf-8"});
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = `ofcourses-cloud-plans-${new Date(bundle.exported_at * 1000).toISOString().slice(0, 10)}.json`;
            anchor.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setBackupFingerprint(bundle.fingerprint);
            setBackupPlanCount(bundle.plans.length);
        } catch {
            setActionErr(zh ? "导出失败，方案尚未删除。请检查网络后重试。" : "Export failed; no plans were deleted. Check your connection and retry.");
        }
    };

    const handleWithdrawConsent = async () => {
        if (!backupFingerprint || !withdrawChecked || withdrawWorking) return;
        setWithdrawWorking(true);
        setActionErr("");
        try {
            await withdrawCloudConsent(backupFingerprint);
            setWithdrawMode(false);
            setWithdrawChecked(false);
            setBackupFingerprint(null);
            setBackupPlanCount(0);
        } catch (e) {
            if (e instanceof AccountError && e.detail === "backup_outdated") {
                setBackupFingerprint(null);
                setBackupPlanCount(0);
                setWithdrawChecked(false);
                setActionErr(zh ? "导出后云端方案又发生了变化。请重新导出最新备份，再确认撤回。" : "Cloud plans changed after export. Export a fresh backup before withdrawing.");
            } else {
                setActionErr(zh ? "撤回失败，云端方案状态未更改。请检查网络后重试。" : "Withdrawal failed. Cloud plans were not changed; check your connection and retry.");
            }
        } finally {
            setWithdrawWorking(false);
        }
    };

    const handleRestoreCloudBackup = async (file: File) => {
        setRestoreWorking(true);
        setRestoreNotice("");
        try {
            if (file.size > 8 * 1024 * 1024) throw new Error("backup_too_large");
            const bundle = JSON.parse(await file.text()) as {
                format?: string;
                version?: number;
                plans?: Array<{name?: string; data?: unknown}>;
            };
            if (bundle.format !== "ofcourses-cloud-schemes" || bundle.version !== 1 || !Array.isArray(bundle.plans)) {
                throw new Error("invalid_cloud_backup");
            }
            if (bundle.plans.length > 50) throw new Error("too_many_plans");
            const existingNames = new Set(schemes.map((scheme) => scheme.name));
            let restored = 0;
            for (const [index, plan] of bundle.plans.entries()) {
                if (!plan.data || typeof plan.data !== "object" || Array.isArray(plan.data)) throw new Error("invalid_plan_data");
                const data = JSON.stringify(plan.data);
                if (new TextEncoder().encode(data).length > 256 * 1024) throw new Error("plan_too_large");
                const base = (plan.name?.trim() || (zh ? `恢复方案 ${index + 1}` : `Restored plan ${index + 1}`)).slice(0, 20);
                const suffixId = Math.random().toString(36).slice(2, 7);
                const suffix = zh ? `（恢复 ${suffixId}）` : ` (restored ${suffixId})`;
                let name = `${base}${suffix}`.slice(0, 40);
                let attempt = 2;
                while (existingNames.has(name)) {
                    const ending = zh ? `（${attempt}）` : ` (${attempt})`;
                    name = `${base.slice(0, 40 - suffix.length - ending.length)}${suffix}${ending}`;
                    attempt += 1;
                }
                await saveScheme(name, data, 0);
                existingNames.add(name);
                restored += 1;
            }
            await refreshSchemes();
            setRestoreNotice(zh ? `已恢复 ${restored} 套方案；每套均以“恢复”副本创建，未覆盖现有方案。` : `Restored ${restored} plans as copies; existing plans were not replaced.`);
        } catch (e) {
            const detail = e instanceof Error ? e.message : "restore_failed";
            setRestoreNotice(zh
                ? (detail === "invalid_cloud_backup" ? "文件不是有效的云端方案导出文件。" : "恢复未完成。请查看方案列表；如仅恢复了一部分，请不要重复导入，以免产生重复副本。")
                : (detail === "invalid_cloud_backup" ? "This is not a valid cloud plan export file." : "Restore did not complete. Check the plan list; avoid importing again if some copies were already restored."));
            await refreshSchemes().catch(() => undefined);
        } finally {
            setRestoreWorking(false);
            if (restoreInputRef.current) restoreInputRef.current.value = "";
        }
    };

    if (!open || !authReady) return null;

    const st = syncLabel(syncState, lastSyncTs, zh);
    const toneCls = st.tone === "ok"
        ? (isDark ? "text-blue-300" : "text-blue-600")
        : st.tone === "warn"
            ? "text-orange-500"
            : (isDark ? "text-white/40" : "text-gray-400");

    /* 未绑定任何云端方案时的归属说明 */
    const ownership = !user
        ? (zh ? "本地方案（未登录，仅存本机）" : "Local plan (not signed in)")
        : !cloudConsent?.accepted
            ? (zh ? "本地方案（云端方案未启用）" : "Local plan (cloud plans not enabled)")
        : currentSchemeId
            ? `${zh ? "云端方案" : "Cloud"} · ${currentSchemeName ?? ""}`
            : (zh ? "新建方案（尚未保存到云端）" : "New plan (not saved to cloud yet)");

    /* ---------- 移动端：底部抽屉 ---------- */
    if (mobile) {
        return (
            <>
                <div className="fixed inset-0 z-[75] bg-black/50" onClick={onClose} />
                <div
                    className={`fixed inset-x-0 bottom-0 z-[76] flex h-[85vh] flex-col rounded-t-2xl border-t shadow-2xl ${
                        isDark ? "border-white/10 bg-[#1e1e2a]" : "border-gray-200 bg-white"
                    }`}
                >
                    <div className="flex shrink-0 items-center justify-between border-b px-4 py-3" style={{borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}}>
                        <span className={`text-sm font-semibold ${isDark ? "text-white/90" : "text-gray-800"}`}>{zh ? "方案管理" : "Manage Plans"}</span>
                        <button onClick={onClose} className={`cursor-pointer border-none bg-transparent text-base leading-none ${isDark ? "text-white/50" : "text-gray-400"}`}>✕</button>
                    </div>
                    <div className="flex-1 overflow-auto p-4">
                        <SchemeBody />
                    </div>
                </div>
                <PickAndConflict />
            </>
        );
    }

    /* ---------- PC：固定尺寸浮窗 ---------- */
    return (
        <>
            <div className="fixed inset-0 z-[75] flex items-center justify-center" style={{background: "rgba(0,0,0,0.45)"}} onClick={onClose}>
                <div
                    className={`flex w-[680px] max-w-[94vw] flex-col rounded-2xl border shadow-2xl ${isDark ? "border-white/10 bg-[#1e1e2a]" : "border-gray-200 bg-white"}`}
                    style={{height: 560, maxHeight: "86vh"}}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex shrink-0 items-center justify-between border-b px-5 py-3" style={{borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}}>
                        <div>
                            <span className={`text-sm font-semibold ${isDark ? "text-white/90" : "text-gray-800"}`}>{zh ? "方案管理" : "Manage Plans"}</span>
                            <span className={`ml-3 text-xs ${toneCls}`}>{st.text}</span>
                        </div>
                        <button onClick={onClose} className={`cursor-pointer border-none bg-transparent text-base leading-none ${isDark ? "text-white/50 hover:text-white" : "text-gray-400 hover:text-gray-700"}`}>✕</button>
                    </div>
                    <div className="flex-1 overflow-auto p-5">
                        <SchemeBody />
                    </div>
                </div>
            </div>
            <PickAndConflict />
        </>
    );

    /* ---------- 内容主体（PC/移动共用；本地备份块 mt-auto 靠下对齐） ---------- */
    function SchemeBody() {
        return (
            <div className="flex h-full min-h-0 flex-col gap-4">
                {/* 归属状态卡 */}
                <div className={`rounded-xl border px-3 py-2.5 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-gray-200 bg-gray-50"}`}>
                    <div className={`text-[10px] uppercase tracking-wide ${isDark ? "text-white/40" : "text-gray-400"}`}>
                        {zh ? "当前归属" : "Current plan"}
                    </div>
                    <div className={`mt-0.5 text-sm font-medium ${isDark ? "text-white/90" : "text-gray-800"}`}>{ownership}</div>
                    <div className={`mt-0.5 flex items-center gap-2 text-[11px] ${toneCls}`}>
                        <span>☁ {st.text}</span>
                        {dirtyHistory && (
                            <span className={isDark ? "text-purple-300" : "text-[#863bff]"}>
                                {zh ? "· 有未保存的改动" : "· unsaved changes"}
                            </span>
                        )}
                    </div>
                </div>

                {/* 云端方案区 */}
                {user ? (
                    cloudConsent?.accepted ? (
                    <div>
                        {syncState === "error" && (
                            <div className={`mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[11px] ${isDark ? "border-orange-400/20 bg-orange-400/[0.04] text-orange-200/80" : "border-orange-200 bg-orange-50 text-orange-700"}`}>
                                <span>{zh ? "云端方案暂时未能加载或同步。" : "Cloud plans could not be loaded or synced."}</span>
                                <button onClick={() => void refreshCloudConsent()} className={`cursor-pointer rounded border px-2 py-1 ${isDark ? "border-white/15" : "border-orange-300 bg-white"}`}>
                                    {zh ? "重新连接" : "Retry"}
                                </button>
                            </div>
                        )}
                        <div className={`mb-1.5 text-xs font-semibold ${isDark ? "text-white/70" : "text-gray-600"}`}>
                            {zh ? "云端方案" : "Cloud plans"}
                        </div>
                        <div className="space-y-1">
                            {schemes.length === 0 && (
                                <div className={`rounded-md border px-2 py-2 text-center text-[11px] ${isDark ? "border-white/10 text-white/40" : "border-gray-200 text-gray-400"}`}>
                                    {zh ? "云端还没有方案，把当前工作台「存为方案」即可开始" : "No cloud plans yet — save your workspace as one"}
                                </div>
                            )}
                            {schemes.map((s) => {
                                const active = s.id === currentSchemeId;
                                const renaming = renamingId === s.id;
                                return (
                                    <div key={s.id} className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 ${
                                        active
                                            ? isDark ? "border-blue-500/40 bg-blue-500/10" : "border-blue-500/40 bg-blue-500/10"
                                            : isDark ? "border-white/10" : "border-gray-200"
                                    }`}>
                                        {renaming ? (
                                            <>
                                                <input
                                                    autoFocus
                                                    value={renameVal}
                                                    onChange={(e) => setRenameVal(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter" && renameVal.trim()) rename(s.id, renameVal.trim()).then(() => setRenamingId(null));
                                                        if (e.key === "Escape") setRenamingId(null);
                                                    }}
                                                    className={`min-w-0 flex-1 rounded border px-1.5 py-0.5 text-xs outline-none ${
                                                        isDark ? "border-white/10 bg-white/5 text-white/90" : "border-gray-200 bg-white text-gray-800"
                                                    }`}
                                                />
                                                <button
                                                    onClick={() => rename(s.id, renameVal.trim()).then(() => setRenamingId(null))}
                                                    className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] font-medium ${
                                                        isDark ? "border-blue-500/40 bg-blue-500/15 text-blue-300" : "border-blue-500/40 bg-blue-500/10 text-blue-600"
                                                    }`}
                                                >{zh ? "确定" : "OK"}</button>
                                                <button
                                                    onClick={() => setRenamingId(null)}
                                                    className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] ${isDark ? "border-white/10 text-white/50" : "border-gray-200 text-gray-500"}`}
                                                >{zh ? "取消" : "Cancel"}</button>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    onClick={() => { if (!active) pickScheme(s.id); }}
                                                    disabled={active}
                                                    className={`min-w-0 flex-1 cursor-pointer border-none bg-transparent text-left text-xs ${
                                                        active
                                                            ? `font-medium ${isDark ? "text-blue-300" : "text-blue-600"}`
                                                            : isDark ? "text-white/80 hover:text-white" : "text-gray-700 hover:text-gray-900"
                                                    }`}
                                                    title={active ? (zh ? "当前方案" : "Current") : (zh ? "切换到此方案（当前数据先自动保存）" : "Switch (current data saved first)")}
                                                >
                                                    <span className="truncate">{s.name}</span>
                                                    {active && <span className={`ml-1.5 text-[9px] ${isDark ? "text-blue-300/70" : "text-blue-600/70"}`}>{zh ? "当前" : "active"}</span>}
                                                </button>
                                                <span className={`shrink-0 text-[9px] ${isDark ? "text-white/30" : "text-gray-400"}`}>
                                                    {new Date(s.updated_at * 1000).toLocaleDateString(zh ? "zh-CN" : "en-US")}
                                                </span>
                                                <button
                                                    onClick={() => handleDuplicate(s.id)}
                                                    disabled={duplicatingId !== null}
                                                    className={`shrink-0 cursor-pointer border-none bg-transparent text-[10px] ${isDark ? "text-white/40 hover:text-white/80" : "text-gray-400 hover:text-gray-700"} ${duplicatingId === s.id ? "opacity-40" : ""}`}
                                                    title={zh ? "复制为新方案（含当前内容）" : "Duplicate as new plan"}
                                                >⧉</button>
                                                <button
                                                    onClick={() => { setRenamingId(s.id); setRenameVal(s.name); }}
                                                    className={`shrink-0 cursor-pointer border-none bg-transparent text-[10px] ${isDark ? "text-white/40 hover:text-white/80" : "text-gray-400 hover:text-gray-700"}`}
                                                    title={zh ? "重命名" : "Rename"}
                                                >✎</button>
                                                <button
                                                    onClick={() => { if (window.confirm(zh ? `确定删除「${s.name}」？云端数据不可恢复。` : `Delete "${s.name}"? Cannot be recovered.`)) removeScheme(s.id); }}
                                                    className={`shrink-0 cursor-pointer border-none bg-transparent text-[10px] ${isDark ? "text-red-400/60 hover:text-red-400" : "text-red-400/70 hover:text-red-500"}`}
                                                    title={zh ? "删除" : "Delete"}
                                                >✕</button>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        <input
                            ref={restoreInputRef}
                            type="file"
                            accept=".json,application/json"
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleRestoreCloudBackup(file);
                            }}
                        />
                        <button
                            disabled={restoreWorking}
                            onClick={() => restoreInputRef.current?.click()}
                            className={`mt-2 cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] ${isDark ? "border-white/10 text-white/65 hover:bg-white/5" : "border-gray-200 text-gray-600 hover:bg-gray-50"} ${restoreWorking ? "opacity-40" : ""}`}
                        >
                            {restoreWorking ? (zh ? "正在恢复…" : "Restoring…") : (zh ? "从导出文件恢复方案" : "Restore plans from exported file")}
                        </button>
                        <div className={`mt-1 text-[10px] ${isDark ? "text-white/35" : "text-gray-400"}`}>
                            {zh ? "选择此前导出的云端方案 JSON 文件。恢复会为每套方案创建副本，不覆盖现有方案。" : "Select a cloud plan JSON file you exported earlier. Each plan is restored as a copy; existing plans are not replaced."}
                        </div>
                        {restoreNotice && <div className={`mt-1 text-[10px] ${restoreNotice.startsWith(zh ? "已恢复" : "Restored") ? (isDark ? "text-blue-300" : "text-blue-700") : "text-red-400"}`}>{restoreNotice}</div>}
                        {/* 新建空白方案 */}
                        <div className="mt-2 flex gap-1.5">
                            <input
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                                placeholder={zh ? "新方案名称，如「保研冲刺」（空白开始）" : "New plan name (starts empty)"}
                                className={`min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none ${
                                    isDark ? "border-white/10 bg-white/5 text-white/90 placeholder-white/30" : "border-gray-200 bg-white text-gray-800 placeholder-gray-400"
                                }`}
                            />
                            <button
                                disabled={creating || !newName.trim()}
                                onClick={handleCreate}
                                className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                                    isDark ? "border-blue-500/40 bg-blue-500/15 text-blue-300 hover:bg-blue-500/25" : "border-blue-500/40 bg-blue-500/10 text-blue-600 hover:bg-blue-500/20"
                                } ${creating || !newName.trim() ? "opacity-40" : ""}`}
                            >
                                {zh ? "新建空白方案" : "New blank plan"}
                            </button>
                        </div>
                        {actionErr && <div className="mt-1.5 text-[10px] text-red-400">{actionErr}</div>}
                        {!withdrawMode ? (
                            <button
                                onClick={() => { setWithdrawMode(true); setWithdrawChecked(false); setBackupFingerprint(null); setBackupPlanCount(0); setActionErr(""); }}
                                className={`mt-3 cursor-pointer border-none bg-transparent p-0 text-[10px] underline ${isDark ? "text-white/35 hover:text-white/60" : "text-gray-400 hover:text-gray-600"}`}
                            >
                                {zh ? "撤回云端方案同意并删除云端数据" : "Withdraw consent and delete cloud plans"}
                            </button>
                        ) : (
                            <div className={`mt-3 rounded-xl border p-3 text-xs leading-relaxed ${isDark ? "border-red-400/20 bg-red-400/[0.04] text-white/70" : "border-red-200 bg-red-50/60 text-gray-700"}`}>
                                <div className={`font-semibold ${isDark ? "text-red-300" : "text-red-700"}`}>
                                    {zh ? "撤回前先导出云端方案" : "Export cloud plans before withdrawing"}
                                </div>
                                <p className="mb-2 mt-1">
                                    {zh
                                        ? "撤回后，本站会删除服务器上该账号的全部云端方案数据并停止同步；账号和本机工作台数据会保留。以后重新启用云端方案时，可以从此前导出的文件恢复方案副本。"
                                        : "Withdrawing deletes all cloud plan data for your account from the server and stops syncing. Your account and this browser's Workspace data remain. If you enable cloud plans again later, you can restore plan copies from the file you exported."}
                                </p>
                                <button
                                    onClick={handleExportCloudBackup}
                                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium ${isDark ? "border-white/15 text-white/80 hover:bg-white/5" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"}`}
                                >
                                    {backupFingerprint
                                        ? (zh ? `已导出 ${backupPlanCount} 套方案，再次导出` : `Exported ${backupPlanCount} plans · Export again`)
                                        : (zh ? `导出全部云端方案（${schemes.length} 套）` : `Export all cloud plans (${schemes.length})`)}
                                </button>
                                <label className="mt-2 flex cursor-pointer items-start gap-2">
                                    <input type="checkbox" checked={withdrawChecked} onChange={(e) => setWithdrawChecked(e.target.checked)} className="mt-0.5" />
                                    <span>{zh ? "我已下载并妥善保存备份，理解撤回后服务器上的云端方案将被删除。" : "I have downloaded and saved the backup, and understand the server-side cloud plans will be deleted."}</span>
                                </label>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    <button
                                        disabled={!backupFingerprint || !withdrawChecked || withdrawWorking}
                                        onClick={handleWithdrawConsent}
                                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium ${isDark ? "border-red-400/30 bg-red-400/10 text-red-300 hover:bg-red-400/15" : "border-red-300 bg-red-50 text-red-700 hover:bg-red-100"} ${!backupFingerprint || !withdrawChecked || withdrawWorking ? "opacity-40" : ""}`}
                                    >
                                        {withdrawWorking ? (zh ? "正在删除…" : "Deleting…") : (zh ? "撤回同意并删除云端方案" : "Withdraw and delete cloud plans")}
                                    </button>
                                    <button
                                        onClick={() => { setWithdrawMode(false); setWithdrawChecked(false); setBackupFingerprint(null); setBackupPlanCount(0); setActionErr(""); }}
                                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs ${isDark ? "border-white/10 text-white/55" : "border-gray-200 text-gray-500"}`}
                                    >{zh ? "取消" : "Cancel"}</button>
                                </div>
                                {actionErr && <div className="mt-2 text-[10px] text-red-400">{actionErr}</div>}
                            </div>
                        )}
                    </div>
                    ) : (
                        <div className={`rounded-xl border p-3 text-xs leading-relaxed ${isDark ? "border-white/10 bg-white/[0.03] text-white/65" : "border-gray-200 bg-gray-50 text-gray-600"}`}>
                            <div className={`mb-2 text-sm font-semibold ${isDark ? "text-white/90" : "text-gray-800"}`}>
                                {zh ? "启用云端方案前，请阅读并同意说明" : "Review and accept before enabling cloud plans"}
                            </div>
                            {cloudConsentLoading ? (
                                <div>{zh ? "正在核验声明状态…" : "Checking consent status…"}</div>
                            ) : cloudConsentError || !cloudConsent ? (
                                <div>
                                    <div>{zh ? "暂时无法核验声明状态，云端方案保持关闭；本机工作台仍可使用。" : "Consent status could not be checked. Cloud plans remain off; local workspace is still available."}</div>
                                    <button onClick={() => void refreshCloudConsent()} className={`mt-2 cursor-pointer rounded-lg border px-3 py-1.5 text-xs ${isDark ? "border-white/15 text-white/75" : "border-gray-300 bg-white text-gray-700"}`}>
                                        {zh ? "重新检查" : "Retry"}
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div className={`space-y-2 rounded-lg border p-2.5 text-xs leading-relaxed ${isDark ? "border-white/10 bg-black/10 text-white/60" : "border-gray-200 bg-white text-gray-600"}`}>
                                        <p><strong>{zh ? "保存内容：" : "Data stored: "}</strong>{zh ? "启用后，本站会在服务器上保存你的云端方案名称，以及方案中的工作台数据，包括各学期的课程记录和自定义课程。" : "When enabled, the site stores your cloud plan names and Workspace data on its server, including course records for each semester and custom courses."}</p>
                                        <p><strong>{zh ? "用途与访问：" : "Purpose and access: "}</strong>{zh ? "云端方案用于在不同设备间同步数据，以及保存和切换多套方案。方案不会公开展示，仅供你登录账号后使用。本站运营者不会主动查阅或另作他用；如因维护、故障排查或安全事件处理确需接触数据，应限于必要范围，并承担保护数据的责任。" : "Cloud plans are used to sync data across devices and to save and switch between plans. They are not publicly displayed and are available through your signed-in account. The site operator will not actively inspect or use them for other purposes. If access is necessary for maintenance, troubleshooting, or a security incident, it should be limited to what is needed, and the operator is responsible for protecting the data."}</p>
                                        <p><strong>{zh ? "本地副本建议：" : "Keep a local copy: "}</strong>{zh ? "为便于你自行保留和恢复数据，建议定期使用本窗口下方的本地 JSON 备份功能，将导出的文件保存在自己可访问的位置。" : "To keep a copy you can restore yourself, regularly use the local JSON backup feature below and save the exported file somewhere you can access."}</p>
                                        <p><strong>{zh ? "启用后的行为：" : "What happens after enabling: "}</strong>{zh ? "如果账号没有云端方案，本站会将本浏览器当前工作台数据创建为第一套云端方案，之后工作台的改动会自动同步。如果账号已有方案，你可以先选择要使用的方案。" : "If your account has no cloud plans, this browser's current Workspace data will be uploaded as the first plan, and later Workspace changes will sync automatically. If plans already exist, you can choose which one to use."}</p>
                                        <p><strong>{zh ? "临时使用与撤回：" : "Temporary use and withdrawal: "}</strong>{zh ? "如果你只需短期使用云端同步，可在使用结束后先导出全部云端方案，再撤回同意。撤回后，本站会删除服务器上该账号的全部云端方案数据并停止同步；账号和本机工作台数据会保留。以后重新启用云端方案时，可以从此前导出的文件恢复方案副本。" : "If you only need cloud sync temporarily, export all cloud plans before withdrawing consent. Withdrawal deletes all cloud plan data for your account from the server and stops syncing; your account and this browser's Workspace data remain. If you enable cloud plans again later, you can restore plan copies from the file you exported."}</p>
                                    </div>
                                    <label className="mt-2 flex cursor-pointer items-start gap-2">
                                        <input type="checkbox" checked={consentChecked} onChange={(e) => setConsentChecked(e.target.checked)} className="mt-0.5" />
                                        <span>{zh ? "我已阅读并理解以上说明，同意启用云端方案。" : "I have read and understood the statement and agree to enable cloud plans."}</span>
                                    </label>
                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                        <button
                                            disabled={!consentChecked || consentWorking || cloudConsentLoading}
                                            onClick={handleAcceptConsent}
                                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium ${isDark ? "border-blue-400/30 bg-blue-400/10 text-blue-200 hover:bg-blue-400/15" : "border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100"} ${!consentChecked || consentWorking ? "opacity-40" : ""}`}
                                        >
                                            {consentWorking ? (zh ? "正在启用…" : "Enabling…") : (zh ? "同意并启用云端方案" : "Agree and enable cloud plans")}
                                        </button>
                                        <span className={`text-[10px] ${isDark ? "text-white/35" : "text-gray-400"}`}>
                                            {zh ? "未同意也可以继续使用本机方案。" : "You can keep using local plans without accepting."}
                                        </span>
                                    </div>
                                    {actionErr && <div className="mt-2 text-[10px] text-red-400">{actionErr}</div>}
                                </>
                            )}
                        </div>
                    )
                ) : (
                    <div className={`rounded-xl border px-3 py-3 text-xs leading-relaxed ${isDark ? "border-white/10 text-white/50" : "border-gray-200 text-gray-500"}`}>
                        {zh ? "登录后可以把当前方案保存到云端，跨设备同步、多套方案自由切换。" : "Sign in to save plans to the cloud and sync across devices."}
                        <div className="mt-2"><AccountButton compact /></div>
                    </div>
                )}

                {/* 本地备份：导入 / 导出（浮窗内容不足一屏时靠下对齐） */}
                <div className="mt-auto">
                    <div className={`mb-1.5 text-xs font-semibold ${isDark ? "text-white/70" : "text-gray-600"}`}>
                        {zh ? "本地备份（JSON 文件）" : "Local backup (JSON)"}
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={onExport}
                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                                isDark ? "border-white/10 text-white/70 hover:bg-white/5" : "border-gray-200 text-gray-600 hover:bg-gray-50"
                            }`}
                        >
                            {zh ? "导出到文件" : "Export"}
                        </button>
                        <button
                            onClick={onPickFile}
                            disabled={hasPending}
                            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                                isDark ? "border-white/10 text-white/70 hover:bg-white/5" : "border-gray-200 text-gray-600 hover:bg-gray-50"
                            } ${hasPending ? "opacity-40" : ""}`}
                        >
                            {zh ? "从文件导入" : "Import"}
                        </button>
                    </div>
                    {/* 导入预览与确认（选择文件后就地展示，不再跳出旧弹窗） */}
                    {importPreview && (
                        <div className={`mt-2 rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed ${
                            isDark ? "border-white/10 bg-white/[0.03] text-white/70" : "border-gray-200 bg-gray-50 text-gray-600"
                        }`}>
                            <pre className="whitespace-pre-wrap font-sans">{importPreview}</pre>
                            {hasPending && (
                                <>
                                    <div className={`mt-1 ${isDark ? "text-white/40" : "text-gray-400"}`}>
                                        {zh ? "合并=与现有数据按学期并集；覆盖=以文件内容完全替换。" : "Merge unions by semester; Overwrite replaces everything."}
                                    </div>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        <button
                                            onClick={onConfirmMerge}
                                            className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                                                isDark ? "border-blue-500/40 bg-blue-500/15 text-blue-300 hover:bg-blue-500/25" : "border-blue-500/40 bg-blue-500/10 text-blue-600 hover:bg-blue-500/20"
                                            }`}
                                        >
                                            {zh ? "合并导入" : "Merge"}
                                        </button>
                                        <button
                                            onClick={onConfirmOverwrite}
                                            className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                                                isDark ? "border-white/10 text-white/70 hover:bg-white/5" : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                            }`}
                                        >
                                            {zh ? "覆盖导入" : "Overwrite"}
                                        </button>
                                        <button
                                            onClick={onCancelImport}
                                            className={`cursor-pointer rounded-lg border-none bg-transparent px-2 py-1 text-xs ${isDark ? "text-white/40 hover:text-white/70" : "text-gray-400 hover:text-gray-600"}`}
                                        >
                                            {zh ? "取消" : "Cancel"}
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                    <div className={`mt-1.5 text-[10px] leading-relaxed ${isDark ? "text-white/35" : "text-gray-400"}`}>
                        {zh
                            ? "导出包含全部学期的历史记录与自定义课程；导入时可选与现有数据合并或覆盖。"
                            : "Export includes all semesters and custom courses; import can merge or overwrite."}
                    </div>
                </div>
            </div>
        );
    }

    /* ---------- 首次绑定选择 + 冲突弹窗（自 SchemeSyncPanel 迁移） ---------- */
    function PickAndConflict() {
        return (
            <>
                {pendingPick && (
                    <div className="fixed inset-0 z-[80] flex items-center justify-center" style={{background: "rgba(0,0,0,0.45)"}} onClick={dismissPick}>
                        <div
                            className={`w-[340px] max-w-[92vw] rounded-2xl border p-4 shadow-2xl ${isDark ? "border-white/10 bg-[#1e1e2a]" : "border-gray-200 bg-white"}`}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className={`mb-1 text-sm font-semibold ${isDark ? "text-white/90" : "text-gray-800"}`}>
                                {zh ? "选择要使用的云端方案" : "Choose a cloud plan"}
                            </div>
                            <div className={`mb-3 text-xs leading-relaxed ${isDark ? "text-white/50" : "text-gray-500"}`}>
                                {zh
                                    ? "检测到你的账号下已有云端方案。选择一套加载到本设备；当前本地的数据（若有）会先自动保存到它原来对应的云端方案。"
                                    : "Pick a cloud plan to load; current local data will be saved to its own cloud plan first."}
                            </div>
                            <div className="mb-3 space-y-1">
                                {schemes.map((s) => (
                                    <button
                                        key={s.id}
                                        onClick={() => pickScheme(s.id)}
                                        className={`w-full cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                                            isDark ? "border-white/10 text-white/80 hover:bg-white/5" : "border-gray-200 text-gray-700 hover:bg-gray-50"
                                        }`}
                                    >
                                        <span className="font-medium">{s.name}</span>
                                        <span className={`ml-2 text-[10px] ${isDark ? "text-white/35" : "text-gray-400"}`}>
                                            {new Date(s.updated_at * 1000).toLocaleString(zh ? "zh-CN" : "en-US")}
                                        </span>
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={dismissPick}
                                className={`w-full cursor-pointer rounded-lg border-none py-1.5 text-xs ${isDark ? "bg-white/5 text-white/60 hover:bg-white/10" : "bg-gray-50 text-gray-500 hover:bg-gray-100"}`}
                            >
                                {zh ? "暂不选择，继续用本地数据" : "Keep using local data"}
                            </button>
                        </div>
                    </div>
                )}
                {conflictServerTs !== null && (
                    <div className="fixed inset-0 z-[80] flex items-center justify-center" style={{background: "rgba(0,0,0,0.45)"}}>
                        <div className={`w-[320px] max-w-[92vw] rounded-2xl border p-4 shadow-2xl ${isDark ? "border-white/10 bg-[#1e1e2a]" : "border-gray-200 bg-white"}`}>
                            <div className={`mb-1 text-sm font-semibold ${isDark ? "text-white/90" : "text-gray-800"}`}>
                                {zh ? "云端方案有更新" : "Cloud plan changed"}
                            </div>
                            <div className={`mb-3 text-xs leading-relaxed ${isDark ? "text-white/50" : "text-gray-500"}`}>
                                {zh
                                    ? `这台设备上的数据与云端版本（${new Date(conflictServerTs * 1000).toLocaleString(zh ? "zh-CN" : "en-US")}）不一致，可能是在另一台设备上修改的。保留哪一边？`
                                    : `Local data differs from the cloud version. Which side wins?`}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => resolveConflict("cloud")}
                                    className={`flex-1 cursor-pointer rounded-lg border py-1.5 text-xs transition-colors ${
                                        isDark ? "border-white/10 text-white/80 hover:bg-white/5" : "border-gray-200 text-gray-700 hover:bg-gray-50"
                                    }`}
                                >
                                    {zh ? "用云端的" : "Use cloud"}
                                </button>
                                <button
                                    onClick={() => resolveConflict("local")}
                                    className="flex-1 cursor-pointer rounded-lg border-none bg-[#863bff] py-1.5 text-xs font-medium text-white hover:opacity-90"
                                >
                                    {zh ? "用本机的" : "Use local"}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </>
        );
    }
};
