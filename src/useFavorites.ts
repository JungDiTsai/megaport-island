import { computed, shallowRef } from 'vue'

const key = 'megaport-island-2027-favorites'

export function useFavorites() {
  const available = shallowRef(true)
  const saved = shallowRef(new Set<string>())

  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(stored)) {
      saved.value = new Set(stored.filter((id): id is string => typeof id === 'string'))
    }
  } catch (error) {
    available.value = error instanceof SyntaxError
  }

  function toggle(id: string) {
    const next = new Set(saved.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    saved.value = next

    try {
      localStorage.setItem(key, JSON.stringify([...next]))
      available.value = true
    } catch {
      available.value = false
    }
  }

  return { saved: computed<ReadonlySet<string>>(() => saved.value), available, toggle }
}
