import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

// Cargar los mismos módulos TypeScript del frontend, sin abrir la base del usuario.
const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true },
})
after(() => server.close())
const load = (file) => server.ssrLoadModule('/src/' + file + '.ts')
const { weeklyRoutine } = await load('data/weeklyRoutine')
const { defaultMode, originalForMode, workoutModes, wednesdaySwap } = await load('data/workoutModes')
const { defaultSettings, canTrack, plannedSets, reconcileSets } = await load('performance')
const { reconcileProgress } = await load('exercises')
const { draftError } = await load('editor/workoutDraft')
const { appId, checksum, formatVersion, schemaVersion } = await load('dataBackup/format')
const { parseBackup } = await load('dataBackup/validate')
const exercises = (day) => day.groups.flatMap((section) => section.exercises)

test('Las 15 rutinas son editables y conservan los descansos, la flexibilidad y la identidad de cada ejercicio', () => {
  const workouts = new Set()
  const identities = new Map()
  for (const day of weeklyRoutine) {
    if (day.weekday === 6 || day.weekday === 0) {
      assert.ok(day.isRest)
      continue
    }
    const wednesday = day.weekday === 3
    assert.equal(defaultMode(day.weekday), wednesday ? 'bodyweight' : 'gym')
    assert.equal(originalForMode(day, defaultMode(day.weekday)), day)
    for (const mode of Object.keys(workoutModes)) {
      const workout = originalForMode(day, mode)
      workouts.add(workout.id)
      assert.equal(draftError(workout), undefined)
      const items = exercises(workout)
      assert.equal(new Set(items.map((item) => item.id)).size, items.length)
      assert.equal(items.at(-1).id, wednesday ? 'full-flexibility' : 'daily-flexibility')
      assert.equal(items.at(-1).minutes, wednesday ? 30 : 15)
      for (const item of items) {
        if (mode !== 'gym') assert.ok(!('distanceKm' in item) && item.category !== 'return')
        if (!canTrack(item)) continue
        const load = defaultSettings(item).mode
        if (mode === 'bodyweight') assert.ok(['body', 'none'].includes(load), item.id)
        const identity = [item.name, item.per, 'seconds' in item, load]
        if (identities.has(item.id)) assert.deepEqual(identities.get(item.id), identity)
        identities.set(item.id, identity)
      }
    }
  }
  assert.equal(workouts.size, 15)
  const jog = exercises(weeklyRoutine[2]).find((item) => item.id === 'easy-jog')
  const march = { ...jog, ...wednesdaySwap(jog) }
  assert.equal(march.id, 'march-in-place')
  assert.equal(wednesdaySwap(march).id, jog.id)
})

test('Un cambio mantiene series compatibles, incluso al reducir y recuperar la cantidad planificada', () => {
  const day = weeklyRoutine[0]
  const home = structuredClone(originalForMode(day, 'dumbbells'))
  const lateral = exercises(home).find((item) => item.id === 'lateral-raise')
  const sets = plannedSets(2)
  Object.assign(sets[1], { completed: true, weight: 6, amount: 12 })
  const record = { exerciseId: lateral.id, kind: 'reps', sets }
  lateral.sets = 1
  const next = reconcileSets([record, { ...record, exerciseId: 'barbell-bench-press' }], home, true)
  assert.deepEqual([...next.affected], ['barbell-bench-press'])
  assert.equal(next.lost.length, 1)
  assert.equal(next.resized[0].sets[1].additional, true)
  assert.deepEqual(reconcileSets(next.resized, day, true).resized, [record])
  assert.equal(reconcileSets([record], home).lost.length, 1)
  lateral.per = 'side'
  const checks = new Set([lateral.id, 'daily-flexibility'])
  assert.deepEqual(reconcileProgress(day, checks, home, true), { retained: ['daily-flexibility'], lost: [lateral.id] })
})

test('Los JSON antiguos se adaptan después de comprobar su integridad y se validan las modalidades', async () => {
  const now = new Date().toISOString()
  const data = {
    sessions: [], templateVersions: [], performances: [], weightPreferences: [], timerPreferences: [],
    exerciseRests: [], cardioRecords: [], flexibilityMeasurements: [], bodyMeasurements: [], bodySettings: [],
    videoAssociations: [],
  }
  async function encode(version) {
    const backup = { appId, formatVersion, schemaVersion: version, exportedAt: now, data }
    return JSON.stringify({ ...backup, checksum: await checksum(backup) })
  }
  const old = await encode(9)
  assert.deepEqual((await parseBackup(old)).data.modeTemplates, [])
  await assert.rejects(parseBackup(old.replace('sessions', 'session')))
  const workout = originalForMode(weeklyRoutine[0], 'dumbbells')
  const date = '2026-12-21'
  const version = { weekday: 1, effectiveFrom: date, workout, createdAt: now, updatedAt: now }
  data.modeTemplates = [{ ...version, mode: 'dumbbells' }, { ...version, mode: 'bodyweight',
    workout: originalForMode(weeklyRoutine[0], 'bodyweight') }]
  data.sessions.push({
    date, workoutId: workout.id, workoutSnapshot: workout, completedIds: [], alternative: 'dumbbells',
    otherWorkouts: { gym: weeklyRoutine[0] }, createdAt: now, updatedAt: now,
  })
  assert.equal((await parseBackup(await encode(schemaVersion))).data.modeTemplates.length, 2)
  data.sessions[0].alternative = 'invalid'
  await assert.rejects(parseBackup(await encode(schemaVersion)))
  data.sessions[0].alternative = 'dumbbells'
  data.modeTemplates[1].mode = 'gym'
  await assert.rejects(parseBackup(await encode(schemaVersion)))
})
