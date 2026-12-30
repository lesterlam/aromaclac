import { useEffect } from 'react'
import type { Recipe } from '../db/schema'
import { getLastRecipeId, setLastRecipeId } from '../lib/lastRecipe'

/**
 * Remembers the open recipe once it is saved, so it can be reopened next time.
 *
 * @returns whether the open recipe exists in the database
 */
export function useRememberRecipe(recipes: Recipe[], recipeId: string): boolean {
  const recipeInDb = recipes.some((r) => r.id === recipeId)

  useEffect(() => {
    if (recipeInDb) setLastRecipeId(recipeId)
  }, [recipeInDb, recipeId])

  return recipeInDb
}

/** The last opened recipe, else the first one, else undefined. */
export function findRecipeToOpen(recipes: Recipe[]): Recipe | undefined {
  const lastId = getLastRecipeId()
  return recipes.find((r) => r.id === lastId) ?? recipes[0]
}
