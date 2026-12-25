import { describe, expect, it } from 'vitest'
import { parseGroceryInput } from './grocery'
describe('parseGroceryInput', () => {
  it('reads a leading quantity with or without a unit', () => {
    expect(parseGroceryInput('2 kg rice')).toEqual({ qty: '2 kg', name: 'rice' })
    expect(parseGroceryInput('6 eggs')).toEqual({ qty: '6', name: 'eggs' })
    expect(parseGroceryInput('3x apples')).toEqual({ qty: '3', name: 'apples' })
  })
  it('reads a trailing multiplier', () => { expect(parseGroceryInput('milk x2')).toEqual({ qty: '2', name: 'milk' }) })
  it('leaves plain names alone, including names that start with a digit word', () => {
    expect(parseGroceryInput('Bread')).toEqual({ name: 'Bread' })
    expect(parseGroceryInput('7up')).toEqual({ name: '7up' })
  })
})
