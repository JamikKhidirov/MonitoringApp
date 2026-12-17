import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { TASK_STATUS_META } from '../constants'
import type { TaskStatus } from '../types'

export interface WorkloadDatum {
  id: string
  name: string
  load: number
  activeTasks: number
}

interface WorkloadChartProps {
  data: WorkloadDatum[]
}

/** Горизонтальная столбчатая диаграмма загрузки сотрудников. */
export function WorkloadChart({ data }: WorkloadChartProps) {
  return (
    <div className="chart-box chart-box--workload">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 26, bottom: 4, left: 2 }}
          barCategoryGap="24%"
        >
          <CartesianGrid
            horizontal={false}
            stroke="var(--chart-grid)"
            strokeDasharray="4 5"
          />
          <XAxis
            type="number"
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tickFormatter={(value) => `${value}%`}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={122}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: 'var(--chart-hover)' }}
            contentStyle={{
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              boxShadow: 'var(--shadow-md)',
              color: 'var(--text)',
              fontSize: 12,
            }}
            labelStyle={{ color: 'var(--text)', fontWeight: 600, marginBottom: 4 }}
            itemStyle={{ color: 'var(--text-secondary)' }}
            formatter={(value) => [`${Number(value)}%`, 'Загрузка']}
          />
          <Bar dataKey="load" name="Загрузка" barSize={16} radius={[0, 7, 7, 0]}>
            {data.map((item) => (
              <Cell
                key={item.id}
                fill={
                  item.load >= 85
                    ? '#ef4444'
                    : item.load >= 65
                      ? '#f59e0b'
                      : '#6366f1'
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export interface StatusDatum {
  status: TaskStatus
  name: string
  value: number
  color: string
}

interface StatusChartProps {
  data: StatusDatum[]
  total: number
}

/** Кольцевая диаграмма распределения задач по статусам. */
export function StatusChart({ data, total }: StatusChartProps) {
  return (
    <div className="status-chart">
      <div className="donut-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={84}
              paddingAngle={3}
              stroke="none"
            >
              {data.map((item) => (
                <Cell key={item.status} fill={item.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: 'var(--surface-elevated)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                boxShadow: 'var(--shadow-md)',
                color: 'var(--text)',
                fontSize: 12,
              }}
              itemStyle={{ color: 'var(--text-secondary)' }}
              formatter={(value) => [`${Number(value)} задач`, 'Количество']}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <strong>{total}</strong>
          <span>всего задач</span>
        </div>
      </div>

      <div className="status-legend">
        {data.map((item) => (
          <div className="status-legend__item" key={item.status}>
            <span
              className="status-legend__dot"
              style={{ backgroundColor: item.color }}
            />
            <span className="status-legend__label">
              {TASK_STATUS_META[item.status].label}
            </span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

export interface CompletionDatum {
  date: string
  label: string
  value: number
}

interface CompletionChartProps {
  data: CompletionDatum[]
}

/** Линейный график динамики выполнения задач за 7 дней. */
export function CompletionChart({ data }: CompletionChartProps) {
  return (
    <div className="chart-box chart-box--line">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 12, right: 18, bottom: 4, left: -18 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--chart-grid)"
            strokeDasharray="4 5"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            dy={8}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            width={38}
          />
          <Tooltip
            cursor={{ stroke: 'var(--border-strong)', strokeDasharray: '4 4' }}
            contentStyle={{
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              boxShadow: 'var(--shadow-md)',
              color: 'var(--text)',
              fontSize: 12,
            }}
            labelStyle={{ color: 'var(--text)', fontWeight: 600, marginBottom: 4 }}
            itemStyle={{ color: 'var(--text-secondary)' }}
            formatter={(value) => [`${Number(value)} задач`, 'Завершено']}
          />
          <Line
            type="monotone"
            dataKey="value"
            name="Завершено"
            stroke="#6366f1"
            strokeWidth={3}
            dot={{
              r: 4,
              fill: 'var(--surface)',
              stroke: '#6366f1',
              strokeWidth: 2,
            }}
            activeDot={{
              r: 6,
              fill: '#6366f1',
              stroke: 'var(--surface)',
              strokeWidth: 3,
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
