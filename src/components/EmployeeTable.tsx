import { Pencil, Trash2 } from 'lucide-react'
import type { Employee, Task } from '../types'
import { calculateWorkload, getActiveTasks } from '../utils/metrics'
import { Avatar } from './Avatar'

interface EmployeeTableProps {
  employees: Employee[]
  tasks: Task[]
  onEdit: (employee: Employee) => void
  onDelete: (employee: Employee) => void
}

/** Таблица сотрудников с показателями активных задач и загрузки. */
export function EmployeeTable({
  employees,
  tasks,
  onEdit,
  onDelete,
}: EmployeeTableProps) {
  return (
    <div className="table-scroll">
      <table className="data-table employee-table">
        <thead>
          <tr>
            <th>Сотрудник</th>
            <th>Должность</th>
            <th>Отдел</th>
            <th className="align-center">Активные задачи</th>
            <th>Загрузка</th>
            <th className="align-right">Действия</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => {
            const activeTasks = getActiveTasks(employee.id, tasks)
            const workload = calculateWorkload(employee.id, tasks)
            const workloadClass =
              workload >= 85
                ? 'workload--high'
                : workload >= 65
                  ? 'workload--medium'
                  : 'workload--low'

            return (
              <tr key={employee.id}>
                <td>
                  <div className="employee-cell">
                    <Avatar
                      name={employee.fullName}
                      color={employee.color}
                      size="md"
                    />
                    <div>
                      <strong>{employee.fullName}</strong>
                      <span>{employee.email}</span>
                    </div>
                  </div>
                </td>
                <td className="muted-cell">{employee.position}</td>
                <td>
                  <span className="department-badge">{employee.department}</span>
                </td>
                <td className="align-center">
                  <span
                    className={`task-count-badge ${
                      activeTasks.length === 0 ? 'task-count-badge--empty' : ''
                    }`}
                  >
                    {activeTasks.length}
                  </span>
                </td>
                <td>
                  <div className={`workload-cell ${workloadClass}`}>
                    <div className="workload-bar">
                      <span style={{ width: `${workload}%` }} />
                    </div>
                    <strong>{workload}%</strong>
                  </div>
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="icon-button icon-button--sm"
                      onClick={() => onEdit(employee)}
                      aria-label={`Редактировать ${employee.fullName}`}
                      title="Редактировать"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button icon-button--sm icon-button--danger"
                      onClick={() => onDelete(employee)}
                      aria-label={`Удалить ${employee.fullName}`}
                      title="Удалить"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
