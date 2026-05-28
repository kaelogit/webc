export const FREE_APP_LIMIT = 5

let isPremium = false

export function setPremium(value: boolean): void {
  isPremium = value
}

export function getPremium(): boolean {
  return isPremium
}
