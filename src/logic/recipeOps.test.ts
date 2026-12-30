import { describe, expect, it } from 'vitest'
import type { EssentialOilLine, Recipe } from '../db/schema'
import {
  addBaseOilRow,
  addEssentialOil,
  minDrops,
  moveEssentialOil,
  removeBaseOilRow,
  removeCategory,
  removeEssentialOil,
  renameCategory,
  scaleDrops,
  updateBaseOil,
  updateEssentialOil,
} from './recipeOps'

const line = (id: string, drops = 1): EssentialOilLine => ({
  id,
  name: id,
  drops,
  maxPercentLimit: null,
})

const recipe: Recipe = {
  id: 'r',
  title: 'Test',
  description: '',
  targetVolumeML: 50,
  baseOils: [{ name: 'Jojoba', ratio: 1 }],
  categories: [
    { id: 'top', name: 'Top', essentialOils: [line('a', 2), line('b', 4), line('c', 5)] },
    { id: 'base', name: 'Base', essentialOils: [line('d', 3)] },
    { id: 'empty', name: 'Empty', essentialOils: [] },
  ],
}

const layout = (r: Recipe) => r.categories.map((c) => c.essentialOils.map((e) => e.id).join(''))
const drops = (r: Recipe) => r.categories.flatMap((c) => c.essentialOils.map((e) => e.drops))

describe('edits to something that no longer exists', () => {
  it.each([
    ['updateBaseOil', updateBaseOil(recipe, 9, { name: 'x' })],
    ['removeBaseOilRow', removeBaseOilRow(recipe, 9)],
    ['renameCategory', renameCategory(recipe, 'gone', 'x')],
    ['removeCategory', removeCategory(recipe, 'gone')],
    ['addEssentialOil', addEssentialOil(recipe, 'gone', line('x'))],
    ['updateEssentialOil', updateEssentialOil(recipe, 'gone', { name: 'x' })],
    ['removeEssentialOil', removeEssentialOil(recipe, 'gone')],
    ['moveEssentialOil', moveEssentialOil(recipe, 'gone', 'a')],
  ])('%s returns the same recipe', (_name, result) => {
    expect(result).toBe(recipe)
  })
})

describe('base oils', () => {
  it('adds at most one empty row', () => {
    const once = addBaseOilRow(recipe)
    expect(once.baseOils).toHaveLength(2)
    expect(addBaseOilRow(once)).toBe(once)
  })

  it('leaves an empty row when the last one is removed', () => {
    expect(removeBaseOilRow(recipe, 0).baseOils).toEqual([{ name: '', ratio: 1 }])
  })
})

describe('removeCategory', () => {
  it('keeps the last category', () => {
    const single = { ...recipe, categories: [recipe.categories[0]] }
    expect(removeCategory(single, 'top')).toBe(single)
  })
})

describe('updateEssentialOil', () => {
  it('finds the line after it moved to another category', () => {
    const moved = moveEssentialOil(recipe, 'a', 'd')
    const updated = updateEssentialOil(moved, 'a', { name: 'Rose' })
    expect(updated.categories[1].essentialOils[0].name).toBe('Rose')
  })
})

describe('moveEssentialOil', () => {
  it.each([
    ['down within a category', 'a', 'c', ['bca', 'd', '']],
    ['up within a category', 'c', 'a', ['cab', 'd', '']],
    ['before a line in another category', 'b', 'd', ['ac', 'bd', '']],
    ['into an empty category', 'a', 'empty', ['bc', 'd', 'a']],
    ['to the end of another category', 'a', 'base', ['bc', 'da', '']],
  ])('moves %s', (_name, id, overId, expected) => {
    expect(layout(moveEssentialOil(recipe, id, overId))).toEqual(expected)
  })

  it('does nothing when dropped on its own category', () => {
    expect(moveEssentialOil(recipe, 'a', 'top')).toBe(recipe)
  })
})

describe('scaleDrops', () => {
  it('scales up and down around the smallest line', () => {
    expect(minDrops(recipe)).toBe(2)
    expect(drops(scaleDrops(recipe, 1))).toEqual([3, 6, 8, 5])
    expect(drops(scaleDrops(recipe, -1))).toEqual([1, 2, 3, 2])
  })

  it('never goes below one drop', () => {
    const one = updateEssentialOil(recipe, 'a', { drops: 1 })
    expect(scaleDrops(one, -1)).toBe(one)
  })
})
