// Shared geographic + gameplay config. Keep LAT0/LON0 in sync with tools/config.py.
export const LAT0 = 40.10735, LON0 = -88.22720;
export const KX = 111320 * Math.cos(LAT0 * Math.PI / 180);
export const KZ = 110574;
export const proj = (lat, lon) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
export const unproj = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];

export const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window && navigator.maxTouchPoints > 0;
export const params = new URLSearchParams(location.search);

// Spawn: south end of the Main Quad lawn looking north toward the Illini Union.
export const SPAWN = { x: -117.2, z: -293.4, yaw: 2.12 }; // at the Alma Mater, looking past her to the Illini Union
