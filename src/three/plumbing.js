export const HEADINGS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
const TURN_CHANCE = 0.34;

/** Routes pipes through an nx * ny * nz lattice so that no two ever share a cell. */
export function createPlumbing([nx, ny, nz], random = Math.random) {
  const taken = new Uint8Array(nx * ny * nz);
  const roll = (n) => Math.floor(random() * n);
  const slot = ([x, y, z]) => x + nx * (y + ny * z);
  const ahead = (cell, heading) => cell.map((v, axis) => v + HEADINGS[heading][axis]);
  const free = (cell) =>
    cell.every((v, axis) => v >= 0 && v < [nx, ny, nz][axis]) && !taken[slot(cell)];

  return {
    /** Claims an empty cell for a new pipe, or returns null if it can't find one. */
    open() {
      for (let tries = 0; tries < 60; tries++) {
        const at = [roll(nx), roll(ny), roll(nz)];
        if (!free(at)) continue;
        taken[slot(at)] = 1;
        return { at, heading: roll(6) };
      }
      return null;
    },

    /** Moves a pipe one cell on. Returns the step taken, or null once it is boxed in. */
    extend(pipe) {
      const open = HEADINGS.map((_, heading) => heading).filter((h) => free(ahead(pipe.at, h)));
      if (!open.length) return null;
      const bends = open.filter((h) => h !== pipe.heading);
      const straight = open.includes(pipe.heading) && (!bends.length || random() > TURN_CHANCE);
      const heading = straight ? pipe.heading : bends[roll(bends.length)];
      const step = { from: pipe.at, heading, turned: heading !== pipe.heading };
      pipe.at = ahead(pipe.at, heading);
      pipe.heading = heading;
      taken[slot(pipe.at)] = 1;
      return step;
    },
  };
}
