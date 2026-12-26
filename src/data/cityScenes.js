// Every painting Tala walks in, under one roof: a city, one of its areas (areas.js) or a room (interiors.js).

import { AREAS, getCityAreas, getPaths } from './areas.js';
import { WORLD_CITIES } from './worldData.js';

const CITIES = Object.fromEntries(WORLD_CITIES.map((city) => [city.id, city]));

const findScene = (sceneId) => AREAS[sceneId] ?? CITIES[sceneId];

/** The way out of a painting is a spot like any other: `kind: 'path'`, and `to` is the scene it leads to. */
function createPathSpot({ to, at, when, lockText }) {
  const { name, subtitle } = findScene(to);
  return { id: `path_${to}`, kind: 'path', to, name, role: subtitle, ...at, isUnlocked: when, lockText };
}

const scenes = new Map(); // scene id -> the scene with its paths, made once so that it stays the same object

/** A city or an area with everything that can be used there, its paths included. */
export function getWalkScene(sceneId) {
  if (!scenes.has(sceneId)) {
    const scene = findScene(sceneId);
    scenes.set(sceneId, { ...scene, spots: [...scene.spots, ...getPaths(sceneId).map(createPathSpot)] });
  }
  return scenes.get(sceneId);
}

/** The city's first painting and its areas. */
export function getCityScenes(cityId) {
  return [CITIES[cityId], ...getCityAreas(cityId)];
}

/** Who waits at a card table in one painting: everybody who can be challenged there now and has not been beaten yet. */
export function getWaitingOpponents(sceneId, campaign) {
  const isTrue = (condition) => !condition || condition(campaign);
  return findScene(sceneId).spots.filter(({ challengerId, isHiddenUntil, challengerRequires }) =>
    challengerId && isTrue(isHiddenUntil) && isTrue(challengerRequires) && !campaign.triad.beatenChallengers.includes(challengerId));
}

/** Everything that can be used anywhere in a city, except in its rooms. */
export function getCitySpots(cityId) {
  return getCityScenes(cityId).flatMap((scene) => scene.spots);
}
