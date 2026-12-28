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
import { PlusIcon } from "./icons";
import { SettingsModal } from "./SettingsModal";
import { SideColumn } from "./SideColumn";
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
      <div className="min-h-screen">
        <SiteHeader onOpenSettings={() => setSettingsOpen(true)} />
        <main
          id="main-content"
          aria-busy="true"
          className="mx-auto w-full max-w-[1120px] px-5 pt-8 pb-20 sm:px-8 sm:pt-10"
        >
          <p role="status" className="text-[13px] text-ink-muted">
            Opening your ledger...
          </p>
          <div
            aria-hidden="true"
            className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:gap-10 xl:gap-14"
          >
            <div className="min-w-0">
              <div className="h-3 w-20 rounded-full bg-cobalt-soft" />
              <div className="mt-3 h-24 w-40 rounded-2xl bg-cobalt-soft" />
              <div className="sheet mt-7 px-4 py-5 sm:px-6">
                <div className="h-3.5 w-24 rounded-full bg-cobalt-soft" />
                <div className="mt-7 h-4 w-11/12 rounded-full bg-cobalt-soft/70" />
                <div className="mt-5 h-4 w-8/12 rounded-full bg-cobalt-soft/70" />
                <div className="mt-5 h-4 w-9/12 rounded-full bg-cobalt-soft/70" />
              </div>
            </div>
            <div className="hidden min-w-0 lg:block">
              <div className="h-72 rounded-2xl bg-cobalt-soft" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  const taskCountLabel =
    visibleTasks.length === 0
      ? "No tasks"
      : `${visibleTasks.length} ${visibleTasks.length === 1 ? "task" : "tasks"}`;

  return (
    <div className="min-h-screen">
      <SiteHeader onOpenSettings={() => setSettingsOpen(true)} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1120px] px-5 pt-6 pb-24 sm:px-8 sm:pt-8"
      >
        {storageError && (
          <div
            role="alert"
            className="mb-8 rounded-lg border-l-[3px] border-danger bg-danger-soft/80 px-4 py-3 text-[13px] leading-relaxed text-ink"
          >
            {storageError}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:gap-10 xl:gap-14">
          <section aria-labelledby="day-heading" className="min-w-0">
            <DayHeading
              selectedDate={selectedDate}
              today={today}
              onSelectDate={handleSelectDate}
              onPrevious={handlePreviousDay}
              onNext={handleNextDay}
              onToday={handleToday}
            />

            <div className="sheet mt-6 sm:mt-7">
              <div className="flex items-center justify-between gap-4 px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
                <p className="text-[13px] font-medium text-ink-muted">{taskCountLabel}</p>
                {!composerOpen && visibleTasks.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-primary h-9 min-h-9 px-3.5"
                    onClick={() => setComposerOpen(true)}
                  >
                    <PlusIcon className="h-4 w-4" />
                    Add task
                  </button>
                )}
              </div>

              <div className="border-t border-dotted border-rule-strong">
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
                  onStartAdd={() => setComposerOpen(true)}
                  onTaskSaved={() => announce("Changes saved.")}
                  onTaskDeleted={() => announce("Task deleted.")}
                  onSubtasksAdded={() => announce("Subtasks added.")}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              </div>
            </div>
          </section>

          <div className="min-w-0">
            <SideColumn selectedDate={selectedDate} today={today} summary={summary} />
          </div>
        </div>
      </main>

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
            className="rounded-xl bg-ink px-4 py-2.5 text-center text-[13px] font-medium text-paper shadow-[0_12px_32px_rgba(19,37,58,0.28)]"
          >
            {notice.message}
          </div>
        )}
      </div>
    </div>
  );
}
