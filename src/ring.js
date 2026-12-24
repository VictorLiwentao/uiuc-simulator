// The map's coordinates are whole decimetres, [x, z, x, z, ...]: as [x, z] corners in metres.
export const ring = (flat) => { const r = []; for (let i = 0; i < flat.length; i += 2) r.push([flat[i] / 10, flat[i + 1] / 10]); return r; };
