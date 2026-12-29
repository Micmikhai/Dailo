"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHydrated } from "@/hooks/useHydrated";
import { useTasks, type NewTaskInput } from "@/hooks/useTasks";
import { DEFAULT_AI_SETTINGS } from "@/lib/ai/providers";
import type { AiProviderId, AiSettings } from "@/lib/ai/types";
import { addDays, formatDateWithYear, isValidDayKey, todayKey } from "@/lib/dates";
import { loadSettings, normalizeSettings, persistSettings } from "@/lib/settings";
import { sortTasksForDay } from "@/lib/tasks/ordering";
import { summarizeTasks } from "@/lib/tasks/summary";
import { DayHeading } from "./DayHeading";
import { DaySummaryBar } from "./DaySummaryBar";
import { SettingsModal } from "./SettingsModal";
import { SiteHeader } from "./SiteHeader";
import { TaskComposer } from "./TaskComposer";
import { TaskList } from "./TaskList";
import type { TaskActions } from "./taskActions";

interface Notice {
  id: number;
  message: string;
}

export function DayPlanner() {
  const {
    tasks,
    isLoading,
    storageError,
    addTask,
    updateTask,
    toggleTaskDone,
    deleteTask,
    addSubtasks,
    updateSubtask,
    toggleSubtask,
    removeSubtask,
    reorderTasks,
  } = useTasks();

  const hydrated = useHydrated();
  const [selectedDateChoice, setSelectedDateChoice] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsOverride, setSettingsOverride] = useState<AiSettings | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeId = useRef(0);

  // Browser-only date and settings are read after hydration, so SSR markup stays identical.
  const today = hydrated ? todayKey() : null;
  const selectedDate = selectedDateChoice ?? today;
  const storedSettings = useMemo(
    () => (hydrated ? loadSettings() : DEFAULT_AI_SETTINGS),
    [hydrated],
  );
  const settings = settingsOverride ?? storedSettings;

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const announce = useCallback((message: string) => {
    noticeId.current += 1;
    setNotice({ id: noticeId.current, message });
  }, []);

  const visibleTasks = useMemo(
    () => (selectedDate ? sortTasksForDay(tasks, selectedDate) : []),
    [tasks, selectedDate],
  );
  const summary = useMemo(() => summarizeTasks(visibleTasks), [visibleTasks]);

  const actions: TaskActions = {
    toggleTaskDone,
    updateTask,
    deleteTask,
    addSubtasks,
    updateSubtask,
    toggleSubtask,
    removeSubtask,
    reorderTasks,
  };

  function handleSelectDate(date: string) {
    if (!isValidDayKey(date)) return;
    setSelectedDateChoice(date);
    setComposerOpen(false);
  }

  function handlePreviousDay() {
    if (selectedDate) handleSelectDate(addDays(selectedDate, -1));
  }

  function handleNextDay() {
    if (selectedDate) handleSelectDate(addDays(selectedDate, 1));
  }

  function handleToday() {
    setSelectedDateChoice(null);
    setComposerOpen(false);
  }

  function handleOpenComposer() {
    setComposerOpen(true);
    // The composer title autofocuses when it mounts; if it is already open, focus it again.
    window.requestAnimationFrame(() => {
      const field = document.getElementById("new-task-title");
      if (field instanceof HTMLInputElement) field.focus();
    });
  }

  function handleAddTask(input: NewTaskInput): boolean {
    if (!addTask(input)) return false;

    setComposerOpen(false);
    announce(
      input.date === selectedDate
        ? "Task added."
        : `Task added to ${formatDateWithYear(input.date)}.`,
    );
    return true;
  }

  function handleSaveSettings(next: AiSettings): boolean {
    if (!persistSettings(next)) return false;

    setSettingsOverride(normalizeSettings(next));
    announce("Settings saved.");
    return true;
  }

  function handleClearKey(provider: AiProviderId): boolean {
    const keyName = provider === "openrouter" ? "openrouterApiKey" : "openaiApiKey";
    const next = normalizeSettings({ ...settings, [keyName]: "" });

    if (!persistSettings(next)) return false;

    setSettingsOverride(next);
    announce("Key removed.");
    return true;
  }

  if (!hydrated || isLoading || !selectedDate || !today) {
    return (
      <div className="min-h-screen p-4 sm:p-6">
        <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-4 sm:gap-6">
          <SiteHeader onOpenSettings={() => setSettingsOpen(true)} />
          <main id="main-content" aria-busy="true" className="flex flex-col gap-4 sm:gap-6">
            <p role="status" className="m-0 text-[14px] text-ink-muted">
              Opening your ledger...
            </p>
            <div aria-hidden="true" className="flex flex-col gap-4 sm:gap-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="h-10 w-[min(18rem,70%)] rounded-xl bg-cobalt-soft sm:h-[46px]" />
                <div className="flex gap-2">
                  <div className="h-11 w-11 rounded-[10px] border border-rule bg-white" />
                  <div className="h-11 w-11 rounded-[10px] border border-rule bg-white" />
                  <div className="h-11 w-[9.75rem] rounded-[10px] border border-rule bg-white" />
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {Array.from({ length: 7 }, (_, index) => (
                  <div key={index} className="h-16 rounded-xl border border-rule bg-white" />
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-12 gap-y-4 rounded-2xl bg-[#b9cdf1] px-6 py-5">
                <div className="h-[52px] w-40 rounded-lg bg-white/40" />
                <div className="h-[52px] min-w-[220px] flex-1 rounded-lg bg-white/40" />
                <div className="h-11 w-28 rounded-[10px] bg-white/40" />
              </div>
              {[0, 1, 2].map((index) => (
                <div key={index} className="flex flex-col gap-2">
                  <div className="h-4 w-28 rounded-full bg-cobalt-soft" />
                  {index === 1 ? (
                    <div className="h-[152px] rounded-2xl border border-rule bg-white" />
                  ) : (
                    <div className="h-[50px] rounded-xl border border-dashed border-dashed-line" />
                  )}
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 sm:p-6">
      <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-4 sm:gap-6">
        <SiteHeader onOpenSettings={() => setSettingsOpen(true)} />

        <main id="main-content" className="flex flex-col gap-4 sm:gap-6">
          {storageError && (
            <div
              role="alert"
              className="rounded-xl border border-[#e6b9b0] bg-danger-soft px-4 py-3 text-[14px] leading-relaxed text-danger-deep"
            >
              {storageError}
            </div>
          )}

          <DayHeading
            selectedDate={selectedDate}
            today={today}
            onSelectDate={handleSelectDate}
            onPrevious={handlePreviousDay}
            onNext={handleNextDay}
            onToday={handleToday}
          />

          <DaySummaryBar summary={summary} onAddTask={handleOpenComposer} />

          {composerOpen && (
            <TaskComposer
              key={selectedDate}
              selectedDate={selectedDate}
              onAdd={handleAddTask}
              onCancel={() => setComposerOpen(false)}
            />
          )}

          <TaskList
            visibleTasks={visibleTasks}
            settings={settings}
            actions={actions}
            showEmptyState={!composerOpen}
            onStartAdd={handleOpenComposer}
            onTaskSaved={() => announce("Changes saved.")}
            onTaskDeleted={() => announce("Task deleted.")}
            onSubtasksAdded={() => announce("Subtasks added.")}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </main>
      </div>

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onClose={() => setSettingsOpen(false)}
          onSave={handleSaveSettings}
          onClearKey={handleClearKey}
        />
      )}

      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
      >
        {notice && (
          <div
            key={notice.id}
            className="rounded-xl bg-cobalt px-4 py-2.5 text-center text-[14px] font-semibold text-white shadow-[0_12px_32px_rgba(23,59,128,0.28)]"
          >
            {notice.message}
          </div>
        )}
      </div>
    </div>
  );
}
