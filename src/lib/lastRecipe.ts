const LAST_RECIPE_ID_KEY = 'aromacalc-last-recipe-id'

export function getLastRecipeId(): string | null {
  return localStorage.getItem(LAST_RECIPE_ID_KEY)
}

export function setLastRecipeId(id: string): void {
  localStorage.setItem(LAST_RECIPE_ID_KEY, id)
}
