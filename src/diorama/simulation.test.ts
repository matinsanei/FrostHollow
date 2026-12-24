import assert from 'node:assert/strict';
import test from 'node:test';
import { getAllSpriteStackDefs } from './sprites';
import {
  computeClampedCameraTarget,
  createSimulationState,
  getLakeField,
  isOnIce,
  LAKE_CENTER_X,
  LAKE_CENTER_Y,
  SCENE_ORDER,
  setSceneMode,
  setWeatherPreset,
  setZoomLevel,
  stepSimulation,
  triggerAmbientGust,
  WORLD_H,
  WORLD_W,
} from './simulation';

test('sprite stacks all contain 8 to 14 valid rectangular pixel-art slices', () => {
  const defs = getAllSpriteStackDefs();
  const keys = Object.keys(defs);
  assert.ok(keys.length >= 16, 'Expected complete library of characters and props');

  for (const key of keys) {
    const def = defs[key];
    assert.ok(
      def.slices.length >= 8 && def.slices.length <= 14,
      `${key} slice count ${def.slices.length} must be between 8 and 14`
    );
    for (let s = 0; s < def.slices.length; s++) {
      const slice = def.slices[s];
      assert.equal(slice.length, def.height, `${key} slice ${s} height mismatch`);
      for (const row of slice) {
        assert.equal(row.length, def.width, `${key} slice ${s} row width mismatch`);
      }
    }
  }
});

test('autonomous AI cycles smoothly across all 4 vignettes in auto mode', () => {
  const state = createSimulationState('skating', 'day');
  state.sceneDuration = 2.0; // short duration for fast unit check
  const visited = new Set<string>([state.activeScene]);

  for (let i = 0; i < 650; i++) {
    stepSimulation(state, 0.05);
    visited.add(state.activeScene);
  }

  for (const scene of SCENE_ORDER) {
    assert.ok(visited.has(scene), `Auto-cycle should visit scene '${scene}'`);
  }
});

test('ice skating preserves momentum, stays on frozen lake, emits skate trails, and enters spin', () => {
  const state = createSimulationState('skating', 'day');
  setSceneMode(state, 'skating');
  let skateTrailsSeen = 0;
  let spinSeen = false;

  for (let i = 0; i < 200; i++) {
    stepSimulation(state, 0.05);
    if (state.skatingSpinning) spinSeen = true;
    for (const tr of state.pendingTrails) {
      if (tr.kind === 'skate') skateTrailsSeen++;
    }
    // Characters stay within the frozen lake pond bounds
    assert.ok(getLakeField(state.chars[0].x, state.chars[0].y) < 1.05);
    assert.ok(getLakeField(state.chars[1].x, state.chars[1].y) < 1.05);
  }

  assert.ok(isOnIce(LAKE_CENTER_X, LAKE_CENTER_Y));
  assert.ok(skateTrailsSeen > 10, 'Skaters should carve persistent skate trails');
  assert.equal(spinSeen, true, 'Skating couple should hold hands and spin periodically');
});

test('force-switching to swing, kite, and camping transitions couple and runs each vignette', () => {
  const state = createSimulationState('skating', 'day');

  // Switch to Swing
  setSceneMode(state, 'swing');
  for (let i = 0; i < 200; i++) stepSimulation(state, 0.05);
  assert.equal(state.activeScene, 'swing');
  assert.equal(state.phase, 'performing');
  assert.ok(state.chars[1].z >= 1.5, 'Swinging character should lift above ground');

  // Switch to Kite Flying
  setSceneMode(state, 'kite');
  for (let i = 0; i < 200; i++) stepSimulation(state, 0.05);
  assert.equal(state.activeScene, 'kite');
  assert.equal(state.phase, 'performing');
  assert.equal(state.kite.active, true);
  assert.ok(state.kite.z >= 30, 'Kite must soar aloft in wind physics');
  assert.equal(state.kite.tail.length, 7);

  // Switch to Camping
  setSceneMode(state, 'camping');
  let heartSeen = false;
  for (let i = 0; i < 240; i++) {
    stepSimulation(state, 0.05);
    if (state.particles.some((p) => p.active && p.kind === 'heart')) {
      heartSeen = true;
    }
  }
  assert.equal(state.activeScene, 'camping');
  assert.equal(state.phase, 'performing');
  assert.equal(state.chars[0].pose, 'camp_sit');
  assert.equal(state.chars[1].pose, 'camp_sit');
  assert.equal(heartSeen, true, 'Camping couple should emit floating pixel hearts');
});

test('camera follow-cam zoom clamps cleanly inside world bounds and weather lighting blends', () => {
  const wide = computeClampedCameraTarget(20, 20, 1);
  assert.equal(wide.x, WORLD_W / 2);
  assert.equal(wide.y, WORLD_H / 2);

  const zoomedCorner = computeClampedCameraTarget(10, 10, 2);
  assert.equal(zoomedCorner.x, WORLD_W / 4);
  assert.equal(zoomedCorner.y, WORLD_H / 4);

  const state = createSimulationState('camping', 'day');
  setZoomLevel(state, 2);
  setWeatherPreset(state, 'night');
  triggerAmbientGust(state, 200, 140);

  for (let i = 0; i < 60; i++) stepSimulation(state, 0.05);
  assert.ok(state.camera.zoom > 1.85, 'Camera should smoothly zoom toward 2x');
  assert.ok(state.lighting.nightWeight > 0.85, 'Lighting should smoothly blend to Cozy Night');
});
