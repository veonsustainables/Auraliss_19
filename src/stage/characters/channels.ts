/** Gives every value of a character its place in a row of numbers. */
export function channels<const T extends readonly string[]>(...names: T) {
  return Object.fromEntries(names.map((n, i) => [n, i])) as Record<T[number], number>;
}
