'use client'

import { useEffect, useState, useTransition } from 'react'
import { generateReport } from '@/lib/actions/reports'
import { DEFAULT_TASKS, NOTES_MAX_LENGTH } from '@/lib/constants'
import { useToast } from '@/components/toast'

export function GenerateReportButton({ clientId }: { clientId: string }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-linear-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-primary)]/25 hover:shadow-[var(--color-primary)]/40 hover:brightness-110 active:scale-[0.98] transition-all"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Generate Report
      </button>

      {open && (
        <GenerateReportDialog clientId={clientId} onClose={() => setOpen(false)} />
      )}
    </>
  )
}

interface TaskItem {
  id: string
  label: string
  checked: boolean
  custom: boolean
}

function GenerateReportDialog({
  clientId,
  onClose,
}: {
  clientId: string
  onClose: () => void
}) {
  const [notes, setNotes] = useState('')
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    DEFAULT_TASKS.map((label, i) => ({
      id: `default-${i}`,
      label,
      checked: false,
      custom: false,
    }))
  )
  const [newTask, setNewTask] = useState('')
  const [isPending, startTransition] = useTransition()
  const { showToast } = useToast()

  // Close on Escape for keyboard users — but never mid-generation.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isPending) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose, isPending])

  function toggleTask(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, checked: !t.checked } : t))
    )
  }

  function addTask() {
    const label = newTask.trim()
    if (!label) return
    setTasks((prev) => [
      ...prev,
      { id: crypto.randomUUID(), label, checked: true, custom: true },
    ])
    setNewTask('')
  }

  function removeTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }

  function handleGenerate() {
    const completedTasks = tasks.filter((t) => t.checked).map((t) => t.label)
    startTransition(async () => {
      // On success the action redirects back to this page; we only get a value
      // back on failure.
      const result = await generateReport(clientId, notes, completedTasks)
      if (result?.error) {
        showToast('error', result.error)
      }
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60"
        onClick={() => !isPending && onClose()}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-2xl shadow-2xl animate-fade-in p-6"
      >
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              Generate report
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              Add optional notes and tasks to highlight what you worked on this month.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Close"
            className="p-1.5 -mr-1.5 -mt-1 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors disabled:opacity-60"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Notes */}
        <label
          htmlFor="report-notes"
          className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2"
        >
          Notes for this report
        </label>
        <textarea
          id="report-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          disabled={isPending}
          maxLength={NOTES_MAX_LENGTH}
          rows={5}
          placeholder="e.g. This month we updated the contact form, fixed a mobile layout issue, and renewed the SSL certificate."
          className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-base)] border border-[var(--color-border)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] text-sm leading-relaxed resize-none focus:outline-none focus:border-[var(--color-primary)]/50 focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all disabled:opacity-60"
        />
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-xs text-[var(--color-text-muted)]">Optional</span>
          <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
            {notes.length}/{NOTES_MAX_LENGTH}
          </span>
        </div>

        {/* Tasks completed */}
        <div className="mt-5">
          <p className="text-sm font-medium text-[var(--color-text-secondary)] mb-2.5">
            Tasks Completed
          </p>
          <div className="space-y-1">
            {tasks.map((task) => (
              <div key={task.id} className="flex items-center gap-2 group">
                <label className="flex flex-1 items-center gap-2.5 py-1 cursor-pointer min-w-0">
                  <input
                    type="checkbox"
                    checked={task.checked}
                    onChange={() => toggleTask(task.id)}
                    disabled={isPending}
                    className="w-4 h-4 shrink-0 rounded accent-[var(--color-primary)] disabled:opacity-60"
                  />
                  <span
                    className={`text-sm truncate ${
                      task.checked
                        ? 'text-[var(--color-text-primary)]'
                        : 'text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {task.label}
                  </span>
                </label>
                {task.custom && (
                  <button
                    type="button"
                    onClick={() => removeTask(task.id)}
                    disabled={isPending}
                    aria-label={`Remove ${task.label}`}
                    className="shrink-0 p-1 rounded-md text-[var(--color-text-muted)] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[var(--color-error)] transition-all disabled:opacity-60"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add custom task */}
          <div className="flex items-center gap-2 mt-3">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addTask()
                }
              }}
              disabled={isPending}
              maxLength={120}
              placeholder="Add a custom task"
              className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-[var(--color-surface-base)] border border-[var(--color-border)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] text-sm focus:outline-none focus:border-[var(--color-primary)]/50 focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all disabled:opacity-60"
            />
            <button
              type="button"
              onClick={addTask}
              disabled={isPending || !newTask.trim()}
              className="shrink-0 h-10 px-4 rounded-lg text-sm font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="h-11 px-5 rounded-xl text-sm font-medium bg-[var(--color-surface-overlay)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isPending}
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-linear-to-r from-[var(--color-primary)] to-[var(--color-primary-light)] text-white font-semibold text-sm shadow-lg shadow-[var(--color-primary)]/25 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:brightness-100 disabled:active:scale-100"
          >
            {isPending ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generating…
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Generate Report
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
