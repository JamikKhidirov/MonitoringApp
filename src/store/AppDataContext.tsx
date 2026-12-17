import {
  createContext,
  useCallback,
  useContext,
  useMemo,
} from 'react'
import type { ReactNode } from 'react'
import { AVATAR_COLORS, STORAGE_KEY } from '../constants'
import { createSeedData } from '../data/mockData'
import { useLocalStorageState } from '../hooks/useLocalStorageState'
import type {
  AppData,
  Employee,
  EmployeeInput,
  Task,
  TaskInput,
  TaskStatus,
  TimeEntry,
  TimeEntryInput,
} from '../types'
import { isValidAppData } from '../utils/backup'
import { clampPercent } from '../utils/format'
import { todayISO } from '../utils/date'

interface AppDataContextValue {
  employees: Employee[]
  tasks: Task[]
  timeEntries: TimeEntry[]
  addEmployee: (input: EmployeeInput) => void
  updateEmployee: (id: string, input: EmployeeInput) => void
  deleteEmployee: (id: string) => void
  addTask: (input: TaskInput) => void
  updateTask: (id: string, input: TaskInput) => void
  moveTask: (id: string, status: TaskStatus) => void
  deleteTask: (id: string) => void
  addTimeEntry: (input: TimeEntryInput) => void
  deleteTimeEntry: (id: string) => void
  /** Снимок всех данных для резервной копии. */
  exportData: () => AppData
  /** Полная замена данных после импорта проверенной резервной копии. */
  replaceData: (next: AppData) => void
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

/** Приводим прогресс к логичному диапазону выбранной колонки. */
function normalizeProgress(status: TaskStatus, progress: number): number {
  const safeProgress = clampPercent(progress)

  switch (status) {
    case 'todo':
      return Math.min(safeProgress, 20)
    case 'in_progress':
      return Math.max(25, Math.min(safeProgress, 80))
    case 'review':
      return Math.max(75, Math.min(safeProgress, 95))
    case 'done':
      return 100
  }
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useLocalStorageState<AppData>(
    STORAGE_KEY,
    createSeedData,
    isValidAppData,
  )

  const addEmployee = useCallback(
    (input: EmployeeInput) => {
      setData((current) => {
        const employee: Employee = {
          ...input,
          id: createId('emp'),
          color:
            input.color ??
            AVATAR_COLORS[current.employees.length % AVATAR_COLORS.length],
          createdAt: todayISO(),
        }
        return {
          ...current,
          employees: [employee, ...current.employees],
        }
      })
    },
    [setData],
  )

  const updateEmployee = useCallback(
    (id: string, input: EmployeeInput) => {
      setData((current) => ({
        ...current,
        employees: current.employees.map((employee) =>
          employee.id === id ? { ...employee, ...input } : employee,
        ),
      }))
    },
    [setData],
  )

  const deleteEmployee = useCallback(
    (id: string) => {
      setData((current) => ({
        ...current,
        employees: current.employees.filter((employee) => employee.id !== id),
        // Удаляем связанные задачи и записи времени, чтобы не осталось «висячих» ссылок.
        tasks: current.tasks.filter((task) => task.assigneeId !== id),
        timeEntries: current.timeEntries.filter((entry) => entry.employeeId !== id),
      }))
    },
    [setData],
  )

  const addTask = useCallback(
    (input: TaskInput) => {
      setData((current) => {
        const task: Task = {
          ...input,
          id: createId('task'),
          progress: normalizeProgress(input.status, input.progress),
          createdAt: todayISO(),
          completedAt: input.status === 'done' ? todayISO() : undefined,
        }

        return {
          ...current,
          tasks: [task, ...current.tasks],
        }
      })
    },
    [setData],
  )

  const updateTask = useCallback(
    (id: string, input: TaskInput) => {
      setData((current) => ({
        ...current,
        tasks: current.tasks.map((task) => {
          if (task.id !== id) return task

          return {
            ...task,
            ...input,
            progress: normalizeProgress(input.status, input.progress),
            completedAt:
              input.status === 'done'
                ? task.completedAt ?? todayISO()
                : undefined,
          }
        }),
      }))
    },
    [setData],
  )

  const moveTask = useCallback(
    (id: string, status: TaskStatus) => {
      setData((current) => ({
        ...current,
        tasks: current.tasks.map((task) => {
          if (task.id !== id) return task

          return {
            ...task,
            status,
            progress: normalizeProgress(status, task.progress),
            completedAt:
              status === 'done' ? task.completedAt ?? todayISO() : undefined,
          }
        }),
      }))
    },
    [setData],
  )

  const deleteTask = useCallback(
    (id: string) => {
      setData((current) => ({
        ...current,
        tasks: current.tasks.filter((task) => task.id !== id),
        timeEntries: current.timeEntries.filter((entry) => entry.taskId !== id),
      }))
    },
    [setData],
  )

  const addTimeEntry = useCallback(
    (input: TimeEntryInput) => {
      setData((current) => {
        const entry: TimeEntry = {
          ...input,
          id: createId('time'),
          createdAt: new Date().toISOString(),
        }
        return {
          ...current,
          timeEntries: [entry, ...current.timeEntries],
        }
      })
    },
    [setData],
  )

  const deleteTimeEntry = useCallback(
    (id: string) => {
      setData((current) => ({
        ...current,
        timeEntries: current.timeEntries.filter((entry) => entry.id !== id),
      }))
    },
    [setData],
  )

  const exportData = useCallback(() => data, [data])

  const replaceData = useCallback(
    (next: AppData) => {
      setData(next)
    },
    [setData],
  )

  const value = useMemo<AppDataContextValue>(
    () => ({
      employees: data.employees,
      tasks: data.tasks,
      timeEntries: data.timeEntries,
      addEmployee,
      updateEmployee,
      deleteEmployee,
      addTask,
      updateTask,
      moveTask,
      deleteTask,
      addTimeEntry,
      deleteTimeEntry,
      exportData,
      replaceData,
    }),
    [
      data,
      addEmployee,
      updateEmployee,
      deleteEmployee,
      addTask,
      updateTask,
      moveTask,
      deleteTask,
      addTimeEntry,
      deleteTimeEntry,
      exportData,
      replaceData,
    ],
  )

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  )
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext)
  if (!context) {
    throw new Error('useAppData должен использоваться внутри AppDataProvider')
  }
  return context
}
