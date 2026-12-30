import { afterEach, describe, expect, it } from 'vitest'
import { createNewRecipe } from '../lib/recipeRepository'
import { db } from './schema'

describe('AromaCalcDB', () => {
  afterEach(async () => {
    await Promise.all([db.oils.clear(), db.baseOils.clear(), db.recipes.clear()])
  })

  it('stores and reads back all three tables', async () => {
    const recipe = createNewRecipe()
    await db.recipes.put(recipe)
    await db.oils.put({ name: 'Lavender', lastUsedMaxPercent: 2 })
    await db.baseOils.put({ name: 'Jojoba' })

    expect(await db.recipes.get(recipe.id)).toEqual(recipe)
    expect(await db.oils.toArray()).toEqual([{ name: 'Lavender', lastUsedMaxPercent: 2 }])
    expect(await db.baseOils.toArray()).toEqual([{ name: 'Jojoba' }])
  })
})
