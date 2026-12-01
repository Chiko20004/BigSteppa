import { describe, expect, it } from 'vitest'
import { BODY, VIEW_BOX } from '../data/bodyMap'
import { BUILT_IN_EXERCISES } from '../data/builtInExercises'
import {
  BUILT_IN_MUSCLES,
  describeMuscles,
  MUSCLE_BEST_VIEW,
  MUSCLE_REGIONS,
  MUSCLES,
  musclesFor,
} from '../data/exerciseMuscles'
import { bestView, closeUp, highlights, pathsInside } from './muscles'

describe('exercise muscles', () => {
  it('covers every built-in exercise, with no muscle listed twice', () => {
    for (const e of BUILT_IN_EXERCISES) {
      const m = BUILT_IN_MUSCLES[e.id]
      expect(m, e.id).toBeDefined()
      if (!m) continue
      expect(m.primary.length, e.id).toBeGreaterThan(0)
      const all = [...m.primary, ...m.secondary]
      expect(new Set(all).size, e.id).toBe(all.length)
    }
    expect(Object.keys(BUILT_IN_MUSCLES).sort()).toEqual(BUILT_IN_EXERCISES.map((e) => e.id).sort())
  })

  it('draws every muscle on at least one side, with paths that exist', () => {
    for (const m of MUSCLES) {
      const { front, back } = MUSCLE_REGIONS[m]
      expect(front.length + back.length, m).toBeGreaterThan(0)
      for (const r of front) expect(BODY.front.some((p) => p.region === r), `${m} front ${r}`).toBe(true)
      for (const r of back) expect(BODY.back.some((p) => p.region === r), `${m} back ${r}`).toBe(true)
    }
  })

  it('falls back to the muscle group for your own exercises', () => {
    expect(musclesFor({ id: 'xYz123', muscleGroup: 'shoulders' }).primary).toEqual([
      'front-delts',
      'side-delts',
      'rear-delts',
    ])
    expect(musclesFor({ id: 'bench-press', muscleGroup: 'chest' }).secondary).toEqual(['front-delts', 'triceps'])
  })

  it('describes them in words', () => {
    expect(describeMuscles(musclesFor({ id: 'bench-press', muscleGroup: 'chest' }))).toBe(
      'Works chest. Also front delts and triceps.',
    )
    expect(describeMuscles(musclesFor({ id: 'leg-extension', muscleGroup: 'quads' }))).toBe('Works quads.')
  })
})

describe('figure', () => {
  const bench = musclesFor({ id: 'bench-press', muscleGroup: 'chest' })
  const rearFly = musclesFor({ id: 'rear-delt-fly', muscleGroup: 'shoulders' })
  const lateral = musclesFor({ id: 'lateral-raise', muscleGroup: 'shoulders' })

  it('fills main muscles over helpers', () => {
    const front = highlights(bench, 'front')
    expect(front.get('chest')).toBe('primary')
    expect(front.get('deltoids')).toBe('secondary')
    expect(front.get('triceps')).toBe('secondary')
    expect(highlights(bench, 'back').get('triceps')).toBe('secondary')
  })

  it('shows rear delts only from the back, side delts from both sides', () => {
    expect(highlights(rearFly, 'front').has('deltoids')).toBe(false)
    expect(highlights(rearFly, 'back').get('deltoids')).toBe('primary')
    expect(highlights(lateral, 'front').get('deltoids')).toBe('primary')
    expect(highlights(lateral, 'back').get('deltoids')).toBe('primary')
  })

  it('picks the side that shows the main muscle', () => {
    expect(bestView(bench)).toBe('front')
    expect(bestView(rearFly)).toBe('back')
    expect(bestView(musclesFor({ id: 'deadlift', muscleGroup: 'back' }))).toBe('back')
    expect(bestView(musclesFor({ id: 'back-squat', muscleGroup: 'quads' }))).toBe('front')
    expect(bestView(musclesFor({ id: 'shrug', muscleGroup: 'back' }))).toBe('back')
    expect(bestView(musclesFor({ id: 'triceps-pushdown', muscleGroup: 'triceps' }))).toBe('back')
  })

  it('only picks a best side the muscle actually shows on', () => {
    for (const m of MUSCLES) expect(MUSCLE_REGIONS[m][MUSCLE_BEST_VIEW[m]].length, m).toBeGreaterThan(0)
  })

  it('crops a square close-up that stays inside the figure', () => {
    const fig = VIEW_BOX.back
    const crop = closeUp(BODY.back, new Set(['calves']), fig)
    expect(crop[2]).toBe(crop[3])
    expect(crop[0]).toBeGreaterThanOrEqual(fig[0])
    expect(crop[0] + crop[2]).toBeLessThanOrEqual(fig[0] + fig[2])
    expect(crop[1] + crop[3]).toBeLessThanOrEqual(fig[1] + fig[3])
    expect(crop[1]).toBeGreaterThan(800) // lower legs, not the whole body
    expect(pathsInside(BODY.back, crop).length).toBeLessThan(BODY.back.length)
    expect(closeUp(BODY.back, new Set(), fig)).toEqual(fig)
  })
})
