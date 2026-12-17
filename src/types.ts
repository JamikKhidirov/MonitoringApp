// Основные типы данных приложения.
// Все сущности хранятся в localStorage в одном объекте AppData.

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done'

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical'

export interface Employee {
  id: string
  fullName: string
  position: string
  department: string
  email: string
  phone: string
  /** Цвет аватара, чтобы карточки сотрудников выглядели живыми и различимыми. */
  color: string
  createdAt: string
}

export interface Task {
  id: string
  title: string
  description: string
  assigneeId: string
  status: TaskStatus
  priority: TaskPriority
  /** Дата начала работ в формате YYYY-MM-DD. */
  startDate: string
  /** Плановая дата завершения в формате YYYY-MM-DD. */
  dueDate: string
  /** Прогресс выполнения в процентах: 0–100. */
  progress: number
  createdAt: string
  /** Заполняется только для завершённых задач. */
  completedAt?: string
  tags: string[]
}

export interface TimeEntry {
  id: string
  employeeId: string
  taskId: string
  /** Дата, за которую списаны часы. */
  date: string
  hours: number
  comment: string
  createdAt: string
}

export interface AppData {
  version: number
  employees: Employee[]
  tasks: Task[]
  timeEntries: TimeEntry[]
  seededAt: string
}

export type EmployeeInput = Omit<Employee, 'id' | 'createdAt' | 'color'> & {
  color?: string
}

export type TaskInput = Omit<Task, 'id' | 'createdAt' | 'completedAt'>

export type TimeEntryInput = Omit<TimeEntry, 'id' | 'createdAt'>
