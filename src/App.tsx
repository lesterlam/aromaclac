import { useCallback, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ErrorBoundary } from './components/ErrorBoundary'
import { LibraryColumn } from './components/LibraryColumn'
import { RecipeWorkspace } from './components/RecipeWorkspace'
import { ReloadPrompt } from './components/ReloadPrompt'
import { SettingsPanel } from './components/SettingsPanel'
import type { BaseOil, Oil, Recipe } from './db/schema'
import { db } from './db/schema'
import { useAutoSave } from './hooks/useAutoSave'
import { findRecipeToOpen, useRememberRecipe } from './hooks/useRecipeNavigation'
import {
  addBaseOilToRecipe,
  addOilToRecipe,
  createNewRecipe,
  deleteAndSelectNext,
  deleteBaseOil,
  deleteOil,
  flushAndCreateNew,
  flushAndSwitchRecipe,
  persistUnlessUntouched,
} from './lib/recipeRepository'

const EMPTY_OILS: Oil[] = []
const EMPTY_BASE_OILS: BaseOil[] = []

async function autoSave(recipe: Recipe): Promise<void> {
  await persistUnlessUntouched(recipe)
}

export default function App() {
  const recipes = useLiveQuery(() => db.recipes.orderBy('title').toArray(), [])

  // Wait for saved recipes, so the last one can be opened from the start
  if (!recipes) {
    return <div className="min-h-svh bg-zinc-100 dark:bg-zinc-950" aria-busy="true" />
  }
  return <Workbench recipes={recipes} />
}

function Workbench({ recipes }: { recipes: Recipe[] }) {
  const oilsLive = useLiveQuery(() => db.oils.orderBy('name').toArray(), [])
  const baseOilsLive = useLiveQuery(() => db.baseOils.orderBy('name').toArray(), [])
  const oils = oilsLive ?? EMPTY_OILS
  const baseOils = baseOilsLive ?? EMPTY_BASE_OILS

  const [recipe, setRecipe] = useState<Recipe>(
    () => findRecipeToOpen(recipes) ?? createNewRecipe(),
  )
  const [libraryFilter, setLibraryFilter] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const [showSettings, setShowSettings] = useState(false)

  const recipeInDb = useRememberRecipe(recipes, recipe.id)

  // Auto-save recipe with debounce
  useAutoSave(recipe, autoSave)

  const flushAndSelectRecipe = useCallback(
    async (id: string) => {
      const found = await flushAndSwitchRecipe(recipe, id)
      if (found) {
        setRecipe(found)
      }
    },
    [recipe],
  )

  const flushAndNewRecipe = useCallback(async () => {
    setRecipe(await flushAndCreateNew(recipe))
  }, [recipe])

  const removeRecipe = useCallback(
    async (id: string) => {
      const next = await deleteAndSelectNext(id)
      setRecipe(next)
    },
    [],
  )

  const removeOilFromLibrary = (name: string) => {
    void deleteOil(name)
  }

  const removeBaseOilFromLibrary = (name: string) => {
    void deleteBaseOil(name)
  }

  const addBaseOilFromLibrary = (oil: BaseOil) => {
    setRecipe((r) => addBaseOilToRecipe(r, oil))
  }

  const addOilFromLibrary = (oil: Oil) => {
    setRecipe((r) => addOilToRecipe(r, oil))
  }

  return (
    <div className="flex min-h-svh flex-col bg-zinc-100 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="border-b border-zinc-200 bg-white px-3 py-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-semibold tracking-tight">AromaCalc</h1>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs text-zinc-500">Saved automatically</p>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-zinc-500">Recipes</span>
              <select
                value={recipeInDb ? recipe.id : ''}
                onChange={(e) => {
                  if (e.target.value) void flushAndSelectRecipe(e.target.value)
                }}
                className="rounded border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-800"
              >
                {!recipeInDb && (
                  <option value="">— current (unsaved) —</option>
                )}
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title || 'Untitled'}
                  </option>
                ))}
              </select>
              {recipeInDb && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete "${recipe.title || 'Untitled'}"?`)) {
                      void removeRecipe(recipe.id)
                    }
                  }}
                  className="rounded px-1.5 py-1 text-xs text-zinc-400 hover:bg-zinc-200 hover:text-red-600 dark:hover:bg-zinc-700 dark:hover:text-red-400"
                  aria-label="Delete recipe"
                >
                  ×
                </button>
              )}
            </label>
            <button
              type="button"
              onClick={() => void flushAndNewRecipe()}
              className="rounded border border-zinc-300 px-2 py-1 text-sm hover:bg-zinc-50 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              New recipe
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="rounded px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Settings"
            >
              ⚙
            </button>
          </div>
        </div>
      </header>

      {showSettings && (
        <SettingsPanel
          activeRecipe={recipe}
          onImportDone={() => {
            setToast('Restored from backup.')
            void db.recipes.toArray().then((list) => {
              if (list.length) setRecipe({ ...list[0] })
            })
          }}
          onError={(m) => setToast(m)}
          onClose={() => setShowSettings(false)}
        />
      )}

      {toast && (
        <div className="border-b border-zinc-200 bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:border-zinc-700 dark:bg-amber-950 dark:text-amber-100">
          {toast}
          <button
            type="button"
            className="ml-2 underline"
            onClick={() => setToast(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-3 p-3 lg:grid lg:min-h-0 lg:grid-cols-[minmax(200px,260px)_1fr] lg:gap-4">
        <ErrorBoundary>
          <LibraryColumn
            essentialOils={oils}
            baseOils={baseOils}
            filter={libraryFilter}
            onFilterChange={setLibraryFilter}
            onAddOilToRecipe={addOilFromLibrary}
            onAddBaseOilToRecipe={addBaseOilFromLibrary}
            onRemoveOil={removeOilFromLibrary}
            onRemoveBaseOil={removeBaseOilFromLibrary}
          />
        </ErrorBoundary>
        <ErrorBoundary>
          <RecipeWorkspace
            recipe={recipe}
            updateRecipe={setRecipe}
            essentialOilLibrary={oils}
            baseOilLibrary={baseOils}
          />
        </ErrorBoundary>
      </main>

      <ReloadPrompt />
    </div>
  )
}
