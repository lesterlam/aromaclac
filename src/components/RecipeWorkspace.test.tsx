import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Recipe } from '../db/schema'
import { createNewRecipe } from '../lib/recipeRepository'
import type { UpdateRecipe } from '../logic/recipeOps'
import { RecipeWorkspace } from './RecipeWorkspace'

function renderWorkspace(recipe: Recipe) {
  const updateRecipe = vi.fn<UpdateRecipe>()
  render(
    <RecipeWorkspace
      recipe={recipe}
      updateRecipe={updateRecipe}
      essentialOilLibrary={[]}
      baseOilLibrary={[]}
    />,
  )
  return updateRecipe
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
    const updateRecipe = renderWorkspace(recipe)

    const buttons = screen.getAllByRole('button', { name: 'Remove category' })
    expect(buttons).toHaveLength(2)

    await userEvent.click(buttons[0])
    expect(updateRecipe).toHaveBeenCalledOnce()
    expect(updateRecipe.mock.calls[0][0](recipe)).toEqual({
      ...recipe,
      categories: [recipe.categories[1]],
    })
  })
})
