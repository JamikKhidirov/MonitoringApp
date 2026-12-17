import { getInitials } from '../utils/format'

interface AvatarProps {
  name: string
  color: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

/** Аватар с инициалами и цветом сотрудника. */
export function Avatar({ name, color, size = 'md', className = '' }: AvatarProps) {
  return (
    <span
      className={`avatar avatar--${size} ${className}`}
      style={{ backgroundColor: color }}
      title={name}
      aria-label={name}
    >
      {getInitials(name)}
    </span>
  )
}
