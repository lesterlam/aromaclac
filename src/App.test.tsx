import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'
import { db, type Recipe } from './db/schema'
import { createNewRecipe } from './lib/recipeRepository'

const LAST_RECIPE_ID_KEY = 'aromacalc-last-recipe-id'

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const titleInput = () => screen.findByPlaceholderText<HTMLInputElement>('Recipe title')
const oilNames = () =>
  screen.queryAllByPlaceholderText<HTMLInputElement>('Oil').map((input) => input.value)
const savedTitles = async () => (await db.recipes.toArray()).map((r) => r.title).sort()

async function saveRecipes(...titles: string[]): Promise<Recipe[]> {
  const recipes = titles.map((title) => ({ ...createNewRecipe(), title }))
  await db.recipes.bulkPut(recipes)
  return recipes
}

afterEach(async () => {
  cleanup()
  localStorage.clear()
  await Promise.all([db.oils.clear(), db.baseOils.clear(), db.recipes.clear()])
})

describe('opening the app', () => {
  it('reopens the last recipe', async () => {
    const [, beta] = await saveRecipes('Alpha', 'Beta')
    localStorage.setItem(LAST_RECIPE_ID_KEY, beta.id)
    render(<App />)
    await waitFor(async () => expect((await titleInput()).value).toBe('Beta'))
  })

  it('opens the first recipe when the last one no longer exists', async () => {
    await saveRecipes('Beta', 'Alpha')
    localStorage.setItem(LAST_RECIPE_ID_KEY, 'gone')
    render(<App />)
    await waitFor(async () => expect((await titleInput()).value).toBe('Alpha'))
  })

  it('does not save untouched blank recipes', async () => {
    const [alpha] = await saveRecipes('Alpha', 'Beta')
    const user = userEvent.setup()
    render(<App />)
    await titleInput()
    await user.click(screen.getByRole('button', { name: 'New recipe' }))
    await wait(600) // longer than the auto-save delay
    await user.selectOptions(screen.getByRole('combobox', { name: /Recipes/ }), alpha.id)
    await waitFor(async () => expect((await titleInput()).value).toBe('Alpha'))
    expect(await savedTitles()).toEqual(['Alpha', 'Beta'])
  })

  it('saves a new recipe once it is edited, and reopens it', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(await titleInput(), ' One')
    await waitFor(async () => expect(await savedTitles()).toEqual(['New Recipe One']))
    cleanup()
    render(<App />)
    await waitFor(async () => expect((await titleInput()).value).toBe('New Recipe One'))
  })
})

describe('editing names', () => {
  it('keeps the new row when "+ Oil" is clicked right after typing a name', async () => {
    const user = userEvent.setup()
    render(<App />)
    await titleInput()
    await user.click(screen.getByRole('button', { name: '+ Oil' }))
    await user.type(screen.getByPlaceholderText('Oil'), 'Lavender')
    await user.click(screen.getByRole('button', { name: '+ Oil' }))
    await wait(300)
    expect(oilNames()).toEqual(['Lavender', ''])
  })

  it('stays on the new recipe and saves the typed name to the old one', async () => {
    const [alpha] = await saveRecipes('Alpha')
    localStorage.setItem(LAST_RECIPE_ID_KEY, alpha.id)
    const user = userEvent.setup()
    render(<App />)
    await waitFor(async () => expect((await titleInput()).value).toBe('Alpha'))
    await user.type(screen.getByLabelText('Name'), 'Jojoba')
    await user.click(screen.getByRole('button', { name: 'New recipe' }))
    await wait(300)
    expect((await titleInput()).value).toBe('New Recipe')
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('')
    expect((await db.recipes.get(alpha.id))?.baseOils).toEqual([{ name: 'Jojoba', ratio: 1 }])
  })

  it('uses the clicked suggestion, not the typed text', async () => {
    await db.oils.put({ name: 'Lavender', lastUsedMaxPercent: null })
    const user = userEvent.setup()
    render(<App />)
    await titleInput()
    await user.click(screen.getByRole('button', { name: '+ Oil' }))
    const input = screen.getByPlaceholderText('Oil')
    await user.type(input, 'lav')
    const row = input.closest('li')!
    await user.click(
      [...row.querySelectorAll('button')].find((b) => b.textContent === 'Lavender')!,
    )
    await wait(300)
    expect(oilNames()).toEqual(['Lavender'])
  })

  it('picks a suggestion with the keyboard', async () => {
    await db.oils.put({ name: 'Lavender', lastUsedMaxPercent: null })
    const user = userEvent.setup()
    render(<App />)
    await titleInput()
    await user.click(screen.getByRole('button', { name: '+ Oil' }))
    await user.type(screen.getByPlaceholderText('Oil'), 'lav{ArrowDown}{Enter}')
    await wait(300)
    expect(oilNames()).toEqual(['Lavender'])
  })
})
