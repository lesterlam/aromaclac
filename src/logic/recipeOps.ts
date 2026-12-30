import type { BaseOilRow, EssentialOilLine, Recipe, RecipeCategory } from '../db/schema'

/**
 * Pure recipe edits. Each takes the current recipe and returns the next one,
 * so callers can pass them to a state updater and never write back an old copy.
 * An edit whose target no longer exists returns the recipe unchanged.
 */

/** Applies an edit to the latest recipe. */
export type UpdateRecipe = (update: (recipe: Recipe) => Recipe) => void

export type EssentialOilPatch = Partial<Omit<EssentialOilLine, 'id'>>

// Base oils

export function updateBaseOil(
  recipe: Recipe,
  index: number,
  patch: Partial<BaseOilRow>,
): Recipe {
  if (!recipe.baseOils[index]) return recipe
  return {
    ...recipe,
    baseOils: recipe.baseOils.map((b, i) => (i === index ? { ...b, ...patch } : b)),
  }
}

/** Adds an empty row unless there already is one. */
export function addBaseOilRow(recipe: Recipe): Recipe {
  if (recipe.baseOils.some((b) => b.name === '')) return recipe
  return { ...recipe, baseOils: [...recipe.baseOils, { name: '', ratio: 1 }] }
}

/** Removes a row, always leaving at least one. */
export function removeBaseOilRow(recipe: Recipe, index: number): Recipe {
  if (!recipe.baseOils[index]) return recipe
  const baseOils = recipe.baseOils.filter((_, i) => i !== index)
  return {
    ...recipe,
    baseOils: baseOils.length > 0 ? baseOils : [{ name: '', ratio: 1 }],
  }
}

// Categories

function updateCategory(
  recipe: Recipe,
  categoryId: string,
  update: (category: RecipeCategory) => RecipeCategory,
): Recipe {
  if (!recipe.categories.some((c) => c.id === categoryId)) return recipe
  return {
    ...recipe,
    categories: recipe.categories.map((c) => (c.id === categoryId ? update(c) : c)),
  }
}

export function addCategory(recipe: Recipe, id: string): Recipe {
  return {
    ...recipe,
    categories: [...recipe.categories, { id, name: 'New category', essentialOils: [] }],
  }
}

export function renameCategory(recipe: Recipe, categoryId: string, name: string): Recipe {
  return updateCategory(recipe, categoryId, (c) => ({ ...c, name }))
}

/** Removes a category, unless it is the last one. */
export function removeCategory(recipe: Recipe, categoryId: string): Recipe {
  const categories = recipe.categories.filter((c) => c.id !== categoryId)
  if (categories.length === 0 || categories.length === recipe.categories.length) return recipe
  return { ...recipe, categories }
}

// Essential oils

export function addEssentialOil(
  recipe: Recipe,
  categoryId: string,
  line: EssentialOilLine,
): Recipe {
  return updateCategory(recipe, categoryId, (c) => ({
    ...c,
    essentialOils: [...c.essentialOils, line],
  }))
}

export function updateEssentialOil(
  recipe: Recipe,
  lineId: string,
  patch: EssentialOilPatch,
): Recipe {
  const categoryId = findCategoryId(recipe, lineId)
  if (!categoryId) return recipe
  return updateCategory(recipe, categoryId, (c) => ({
    ...c,
    essentialOils: c.essentialOils.map((e) => (e.id === lineId ? { ...e, ...patch } : e)),
  }))
}

export function removeEssentialOil(recipe: Recipe, lineId: string): Recipe {
  const categoryId = findCategoryId(recipe, lineId)
  if (!categoryId) return recipe
  return updateCategory(recipe, categoryId, (c) => ({
    ...c,
    essentialOils: c.essentialOils.filter((e) => e.id !== lineId),
  }))
}

/** The category with this id, or the category containing the oil line with this id. */
export function findCategoryId(recipe: Recipe, id: string): string | null {
  const category = recipe.categories.find(
    (c) => c.id === id || c.essentialOils.some((e) => e.id === id),
  )
  return category?.id ?? null
}

/** Moves an oil line to the position of another line, or to the end of a category. */
export function moveEssentialOil(recipe: Recipe, lineId: string, overId: string): Recipe {
  if (lineId === overId) return recipe
  const source = recipe.categories.find((c) => c.essentialOils.some((e) => e.id === lineId))
  const targetId = findCategoryId(recipe, overId)
  const target = recipe.categories.find((c) => c.id === targetId)
  if (!source || !target) return recipe

  const overIndex = target.essentialOils.findIndex((e) => e.id === overId)
  // Dropped on its own category rather than on another line
  if (source === target && overIndex < 0) return recipe

  const line = source.essentialOils.find((e) => e.id === lineId)!
  return {
    ...recipe,
    categories: recipe.categories.map((c) => {
      if (c !== source && c !== target) return c
      const essentialOils = c.essentialOils.filter((e) => e.id !== lineId)
      if (c === target) {
        essentialOils.splice(overIndex >= 0 ? overIndex : essentialOils.length, 0, line)
      }
      return { ...c, essentialOils }
    }),
  }
}

// Scaling

/** The fewest drops of any essential oil, or 0 if there are none. */
export function minDrops(recipe: Recipe): number {
  const drops = recipe.categories.flatMap((c) => c.essentialOils.map((e) => e.drops))
  return drops.length > 0 ? Math.min(...drops) : 0
}

/** Scales all drops so the smallest line gains or loses one drop, never below 1. */
export function scaleDrops(recipe: Recipe, change: 1 | -1): Recipe {
  const min = minDrops(recipe)
  if (min <= 0 || min + change < 1) return recipe
  const factor = (min + change) / min
  return {
    ...recipe,
    categories: recipe.categories.map((c) => ({
      ...c,
      essentialOils: c.essentialOils.map((e) => ({
        ...e,
        drops: Math.max(1, Math.round(e.drops * factor)),
      })),
    })),
  }
}
