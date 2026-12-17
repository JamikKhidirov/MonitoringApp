import { useEffect, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'

/**
 * useState с автоматической синхронизацией в localStorage.
 * Дополнительно слушает событие storage, чтобы изменения подхватывались
 * в других вкладках того же браузера.
 */
export function useLocalStorageState<T>(
  key: string,
  initialValue: T | (() => T),
  isValid?: (value: unknown) => boolean,
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        if (!isValid || isValid(parsed)) {
          return parsed as T
        }
      }
    } catch (error) {
      console.warn(`Не удалось прочитать localStorage по ключу «${key}»`, error)
    }

    const fallback =
      typeof initialValue === 'function'
        ? (initialValue as () => T)()
        : initialValue

    try {
      localStorage.setItem(key, JSON.stringify(fallback))
    } catch (error) {
      console.warn(`Не удалось сохранить начальные данные в localStorage`, error)
    }

    return fallback
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch (error) {
      console.warn(`Не удалось сохранить данные в localStorage`, error)
    }
  }, [key, state])

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== key || !event.newValue) return

      try {
        const nextValue: unknown = JSON.parse(event.newValue)
        if (!isValid || isValid(nextValue)) {
          setState(nextValue as T)
        }
      } catch {
        // Повреждённые данные из другой вкладки просто игнорируем.
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [key, isValid])

  return [state, setState]
}
