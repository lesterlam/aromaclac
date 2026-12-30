import { useMemo, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  useDroppable,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Recipe, BaseOil, Oil } from '../db/schema'
import { useOilNameField } from '../hooks/useOilNameField'
import { createEssentialOilLine } from '../lib/recipeRepository'
import {
  calculateBaseVolumes,
  getSafetyStatus,
  oilMlInCategory,
  roundMlForDisplay,
  totalOilMlInRecipe,
} from '../logic/aroma'
import {
  addBaseOilRow,
  addCategory,
  addEssentialOil,
  findCategoryId,
  minDrops,
  moveEssentialOil,
  removeBaseOilRow,
  removeCategory,
  removeEssentialOil,
  renameCategory,
  scaleDrops,
  updateBaseOil,
  updateEssentialOil,
  type EssentialOilPatch,
  type UpdateRecipe,
} from '../logic/recipeOps'

interface RecipeWorkspaceProps {
  recipe: Recipe
  updateRecipe: UpdateRecipe
  essentialOilLibrary: Oil[]
  baseOilLibrary: BaseOil[]
}

export function RecipeWorkspace({
  recipe,
  updateRecipe,
  essentialOilLibrary,
  baseOilLibrary,
}: RecipeWorkspaceProps) {
  const baseCalculated = useMemo(
    () => calculateBaseVolumes(recipe.baseOils ?? [], recipe.targetVolumeML),
    [recipe.baseOils, recipe.targetVolumeML],
  )
  const totalBaseMl = recipe.targetVolumeML

  // Track which category is being hovered during drag
  const [hoveredCategoryId, setHoveredCategoryId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event
    if (!over) {
      setHoveredCategoryId(null)
      return
    }
    const overId = String(over.id)
    const containerId = findCategoryId(recipe, overId)
    setHoveredCategoryId(containerId)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setHoveredCategoryId(null)
    const { active, over } = event
    if (!over) return
    updateRecipe((r) => moveEssentialOil(r, String(active.id), String(over.id)))
  }

  const hasOils = recipe.categories.some((c) => c.essentialOils.length > 0)
  const canDecrease = minDrops(recipe) > 1

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-zinc-200 bg-white p-3 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
        Recipe Workspace
      </h2>

      <div className="mb-4 flex flex-col gap-3">
        <input
          value={recipe.title}
          onChange={(e) =>
            updateRecipe((r) => ({ ...r, title: e.target.value }))
          }
          autoComplete="off"
          placeholder="Recipe title"
          className="w-full rounded border border-zinc-300 px-2 py-1.5 text-sm font-medium dark:border-zinc-600 dark:bg-zinc-800"
        />
        <textarea
          value={recipe.description}
          onChange={(e) =>
            updateRecipe((r) => ({ ...r, description: e.target.value }))
          }
          autoComplete="off"
          placeholder="Description (optional)"
          rows={2}
          className="w-full resize-none rounded border border-zinc-300 px-2 py-1.5 text-sm text-zinc-600 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
        />
      </div>

      <div className="mb-2 mt-4 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase text-zinc-500">
          Base oils
        </h3>
        <label className="flex items-center gap-1 text-xs">
          <span className="text-zinc-500">Volume (ml)</span>
          <input
            type="number"
            min={0}
            step={0.01}
            value={recipe.targetVolumeML}
            onChange={(e) =>
              updateRecipe((r) => ({
                ...r,
                targetVolumeML: parseFloat(e.target.value) || 0,
              }))
            }
            autoComplete="off"
            className="w-24 rounded border border-zinc-300 px-2 py-1 text-sm tabular-nums dark:border-zinc-600 dark:bg-zinc-800"
          />
        </label>
      </div>
      <div className="mb-6 space-y-2">
        {(recipe.baseOils ?? []).map((row, i) => {
          const calc = baseCalculated[i]
          return (
            <BaseOilRow
              key={`${recipe.id}-base-${i}`}
              name={row.name}
              ratio={row.ratio}
              calculatedML={calc?.calculatedML ?? 0}
              library={baseOilLibrary}
              onUpdate={(patch) => updateRecipe((r) => updateBaseOil(r, i, patch))}
              onRemove={() => updateRecipe((r) => removeBaseOilRow(r, i))}
            />
          )
        })}
        <button
          type="button"
          onClick={() => updateRecipe(addBaseOilRow)}
          className="text-xs font-medium text-violet-600 hover:underline dark:text-violet-400"
        >
          + Base oil
        </button>
      </div>

      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase text-zinc-500">
          Categories & essential oils
          {(() => {
            const totalOilMl = totalOilMlInRecipe(recipe)
            const totalPct = totalBaseMl > 0 ? ((totalOilMl / totalBaseMl) * 100).toFixed(1) : '0'
            return (
              <span className="normal-case font-normal text-zinc-400">
                ({totalPct}% of base oil)
              </span>
            )
          })()}
          <span className="flex gap-1">
            <button
              type="button"
              onClick={() => updateRecipe((r) => scaleDrops(r, -1))}
              disabled={!canDecrease}
              className="rounded border border-zinc-300 px-1.5 py-0.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => updateRecipe((r) => scaleDrops(r, 1))}
              disabled={!hasOils}
              className="rounded border border-zinc-300 px-1.5 py-0.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              +
            </button>
          </span>
        </h3>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="space-y-4">
          {recipe.categories.map((cat) => {
            const catOilMl = oilMlInCategory(recipe, cat.id)
            const oilPct =
              totalBaseMl > 0
                ? ((catOilMl / totalBaseMl) * 100).toFixed(1)
                : '0'
            const ids = cat.essentialOils.map((e) => e.id)

            return (
              <SortableCategory
                key={cat.id}
                category={cat}
                oilPct={oilPct}
                ids={ids}
                totalBaseMl={totalBaseMl}
                canRemove={recipe.categories.length > 1}
                isOver={hoveredCategoryId === cat.id}
                essentialOilLibrary={essentialOilLibrary}
                updateRecipe={updateRecipe}
              />
            )
          })}
        </div>
      </DndContext>

      <button
        type="button"
        onClick={() => {
          const id = crypto.randomUUID()
          updateRecipe((r) => addCategory(r, id))
        }}
        className="mt-4 text-xs font-medium text-violet-600 hover:underline dark:text-violet-400"
      >
        + Category
      </button>
    </section>
  )
}

function SortableCategory({
  category,
  oilPct,
  ids,
  totalBaseMl,
  canRemove,
  isOver,
  essentialOilLibrary,
  updateRecipe,
}: {
  category: {
    id: string
    name: string
    essentialOils: {
      id: string
      name: string
      drops: number
      maxPercentLimit: number | null
    }[]
  }
  oilPct: string
  ids: string[]
  totalBaseMl: number
  canRemove: boolean
  isOver: boolean
  essentialOilLibrary: Oil[]
  updateRecipe: UpdateRecipe
}) {
  // Use droppable so empty categories can receive drops
  const { setNodeRef } = useDroppable({
    id: category.id,
  })

  return (
    <div
      ref={setNodeRef}
      className={`rounded-lg border border-zinc-200 bg-zinc-50/80 p-2 dark:border-zinc-700 dark:bg-zinc-800/50 ${isOver ? 'ring-2 ring-violet-500' : ''}`}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <input
          value={category.name}
          onChange={(e) => updateRecipe((r) => renameCategory(r, category.id, e.target.value))}
          autoComplete="off"
          className="rounded border border-zinc-300 bg-white px-2 py-1 text-sm font-medium dark:border-zinc-600 dark:bg-zinc-900"
          aria-label="Category name"
        />
        <span className="text-xs text-zinc-500">
          {oilPct}% of base oil
        </span>
        {category.essentialOils.length === 0 && canRemove && (
          <button
            type="button"
            onClick={() => updateRecipe((r) => removeCategory(r, category.id))}
            className="ml-auto text-xs text-zinc-400 hover:text-red-600 dark:hover:text-red-400"
            aria-label="Remove category"
          >
            Remove
          </button>
        )}
      </div>

      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="space-y-2">
          {category.essentialOils.map((eo) => (
            <SortableEoRow
              key={eo.id}
              eo={eo}
              totalBaseMl={totalBaseMl}
              library={essentialOilLibrary}
              onUpdate={(patch) => updateRecipe((r) => updateEssentialOil(r, eo.id, patch))}
              onRemove={() => updateRecipe((r) => removeEssentialOil(r, eo.id))}
            />
          ))}
        </ul>
      </SortableContext>

      <button
        type="button"
        onClick={() => {
          const line = createEssentialOilLine('')
          updateRecipe((r) => addEssentialOil(r, category.id, line))
        }}
        className="mt-2 text-xs text-violet-600 hover:underline dark:text-violet-400"
      >
        + Oil
      </button>
    </div>
  )
}

function SortableEoRow({
  eo,
  totalBaseMl,
  library,
  onUpdate,
  onRemove,
}: {
  eo: {
    id: string
    name: string
    drops: number
    maxPercentLimit: number | null
  }
  totalBaseMl: number
  library: Oil[]
  onUpdate: (patch: EssentialOilPatch) => void
  onRemove: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: eo.id })

  const { inputRef, inputProps, ...suggestionList } = useOilNameField(
    eo.name,
    library,
    (next) => onUpdate({ name: next }),
  )

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : 1,
  }

  const safety = getSafetyStatus(
    eo.drops,
    eo.maxPercentLimit,
    totalBaseMl,
  )
  const unsafe = !safety.isSafe && eo.maxPercentLimit != null
  const tip =
    unsafe && safety.suggestedBaseML != null
      ? `Increase Base Volume to ${roundMlForDisplay(safety.suggestedBaseML).toFixed(2)} ml to be safe.`
      : undefined

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="relative flex flex-wrap items-end gap-2 rounded border border-zinc-200 bg-white p-2 dark:border-zinc-600 dark:bg-zinc-900"
    >
      <button
        type="button"
        className="cursor-grab touch-none px-1 text-zinc-400 hover:text-zinc-600 active:cursor-grabbing"
        aria-label="Drag to reorder or move category"
        {...attributes}
        {...listeners}
      >
        ⋮⋮
      </button>
      <label className="min-w-[100px] flex-1 text-xs">
        Name
        <input
          ref={inputRef}
          {...inputProps}
          placeholder="Oil"
          className="mt-0.5 w-full rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-800"
        />
      </label>
      <label className="w-16 text-xs">
        Drops
        <input
          type="number"
          min={0}
          step={1}
          value={eo.drops}
          onChange={(e) =>
            onUpdate({ drops: parseInt(e.target.value, 10) || 0 })
          }
          autoComplete="off"
          className="mt-0.5 w-full rounded border border-zinc-300 px-2 py-1 text-sm tabular-nums dark:border-zinc-600 dark:bg-zinc-800"
        />
      </label>
      <label className="w-24 text-xs">
        Max % limit
        <input
          type="number"
          min={0}
          step={0.01}
          placeholder="None"
          value={eo.maxPercentLimit ?? ''}
          onChange={(e) => {
            const val = e.target.value
            onUpdate({
              maxPercentLimit: val === '' ? null : (parseFloat(val) || 0),
            })
          }}
          autoComplete="off"
          className="mt-0.5 w-full rounded border border-zinc-300 px-2 py-1 text-sm tabular-nums dark:border-zinc-600 dark:bg-zinc-800"
        />
      </label>
      <span
        className={`text-xs tabular-nums ${unsafe ? 'font-medium text-red-600 dark:text-red-400' : 'text-zinc-700 dark:text-zinc-300'}`}
        title={tip}
      >
        {unsafe ? '⚠ ' : ''}
        Current %: {safety.currentPercentDisplay}%
      </span>
      <button
        type="button"
        onClick={onRemove}
        className="text-xs text-zinc-500 hover:text-red-600"
      >
        Remove
      </button>

      {/* Autocomplete suggestions */}
      <SuggestionList {...suggestionList} className="left-6 w-48" />
    </li>
  )
}

function BaseOilRow({
  name,
  ratio,
  calculatedML,
  library,
  onUpdate,
  onRemove,
}: {
  name: string
  ratio: number
  calculatedML: number
  library: BaseOil[]
  onUpdate: (patch: { name?: string; ratio?: number }) => void
  onRemove: () => void
}) {
  const { inputRef, inputProps, ...suggestionList } = useOilNameField(
    name,
    library,
    (next) => onUpdate({ name: next }),
  )

  return (
    <div className="relative border-b border-zinc-100 pb-2 dark:border-zinc-800">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-[100px] flex-1 text-xs">
          Name
          <input
            ref={inputRef}
            {...inputProps}
            className="mt-0.5 w-full rounded border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-800"
          />
        </label>
        <label className="w-20 text-xs">
          Parts
          <input
            type="number"
            min={0}
            step={0.1}
            value={ratio}
            onChange={(e) =>
              onUpdate({ ratio: parseFloat(e.target.value) || 0 })
            }
            autoComplete="off"
            className="mt-0.5 w-full rounded border border-zinc-300 px-2 py-1 text-sm tabular-nums dark:border-zinc-600 dark:bg-zinc-800"
          />
        </label>
        <span className="text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
          → {roundMlForDisplay(calculatedML).toFixed(2)} ml
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="text-xs text-zinc-500 hover:text-red-600"
        >
          Remove
        </button>
      </div>

      {/* Autocomplete suggestions */}
      <SuggestionList {...suggestionList} className="left-0 w-full" />
    </div>
  )
}

function SuggestionList({
  suggestions,
  selectedIndex,
  select,
  className,
}: {
  suggestions: { name: string }[]
  selectedIndex: number
  select: (name: string) => void
  className: string
}) {
  if (suggestions.length === 0) return null
  return (
    <ul
      // Keep focus in the input, so a click selects instead of committing the typed text
      onMouseDown={(e) => e.preventDefault()}
      className={`absolute top-full z-10 mt-1 max-h-40 overflow-y-auto rounded border border-zinc-300 bg-white shadow-lg dark:border-zinc-600 dark:bg-zinc-800 ${className}`}
    >
      {suggestions.map((oil, index) => (
        <li key={oil.name}>
          <button
            type="button"
            tabIndex={-1}
            onClick={() => select(oil.name)}
            className={`w-full px-3 py-1.5 text-left text-sm hover:bg-violet-50 dark:hover:bg-zinc-700 ${
              index === selectedIndex ? 'bg-violet-100 dark:bg-violet-900' : ''
            }`}
          >
            {oil.name}
          </button>
        </li>
      ))}
    </ul>
  )
}
