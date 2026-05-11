// Calcula la posición flotante entre dos elementos
// Ej: entre pos 1.0 y 2.0 devuelve 1.5
// Ej: primer elemento devuelve 1000
export function getPositionBetween(prevPosition, nextPosition) {
  if (prevPosition === null && nextPosition === null) return 1000
  if (prevPosition === null) return nextPosition / 2
  if (nextPosition === null) return prevPosition + 1000
  return (prevPosition + nextPosition) / 2
}

// Calcula posiciones equidistantes para un array reordenado
// Usado cuando los gaps se vuelven muy pequeños (< 0.001)
export function recalculatePositions(items) {
  return items.map((item, index) => ({
    ...item,
    position: (index + 1) * 1000
  }))
}
