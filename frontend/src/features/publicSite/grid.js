// Equal arc spacing along meridians and along each parallel.
export const rows = 256

export function* parallels() {
  for (let i = 0; i < rows; i++) {
    const latitude = 90 - (i + 0.5) * 180 / rows
    const count = Math.round(2 * rows * Math.cos(latitude * Math.PI / 180))
    yield { latitude, count }
  }
}
