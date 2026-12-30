import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Recipe } from '../db/schema'
import { createNewRecipe } from '../lib/recipeRepository'
import { RecipeWorkspace } from './RecipeWorkspace'

function renderWorkspace(recipe: Recipe) {
  const onRecipeChange = vi.fn()
  render(
    <RecipeWorkspace
      recipe={recipe}
      onRecipeChange={onRecipeChange}
      essentialOilLibrary={[]}
      baseOilLibrary={[]}
    />,
  )
  return onRecipeChange
}

describe('RecipeWorkspace', () => {
  it('shows one Remove button per empty category, and it removes that category', async () => {
    const recipe: Recipe = {
      ...createNewRecipe(),
      categories: [
        { id: 'top', name: 'Top', essentialOils: [] },
        { id: 'base', name: 'Base', essentialOils: [] },
      ],
    }
    const onRecipeChange = renderWorkspace(recipe)

    const buttons = screen.getAllByRole('button', { name: 'Remove category' })
    expect(buttons).toHaveLength(2)

    await userEvent.click(buttons[0])
    expect(onRecipeChange).toHaveBeenCalledWith({
      ...recipe,
      categories: [recipe.categories[1]],
    })
  })
})
