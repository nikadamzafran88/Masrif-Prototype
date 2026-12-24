import test from 'node:test'
import assert from 'node:assert/strict'
import {checkPassword, evaluatePassword, minLength} from '../src/lib/passwordRules.js'

const person = {username: 'adam.demo', name: 'Adam Zafran', mobile: '0123456789'}

test('the minimum is 10 characters', () => {
  assert.equal(minLength, 10)
  assert.equal(checkPassword('purple-g1!', person).ok, true)
  assert.equal(checkPassword('purple-g1', person).ok, false)
})

test('common passwords are refused, even with digits or symbols added', () => {
  for (const word of [
    'password123456',
    'Password1!',
    'P@ssw0rd123',
    'qwertyuiop12',
    '1234567890',
    'iloveyou2026',
    'sayang12345',
    'Admin@123456'
  ]) {
    assert.equal(checkPassword(word, person).ok, false, word)
  }
})

test('personal details and the app name are refused', () => {
  for (const word of ['adamzafran88', 'adam.demo2026', 'SKEB2026secure', 'my0123456789x']) {
    assert.equal(checkPassword(word, person).ok, false, word)
  }
})

test('repeats and sequences are refused', () => {
  for (const word of ['aaaaaaaaaaaa', 'abababababab', 'abcdefghijkl', '9876543210987']) {
    assert.equal(checkPassword(word, person).ok, false, word)
  }
})

test('long passphrases and mixed passwords are accepted', () => {
  for (const word of ['blue kettle orbit lemon 7!', 'purple-giraffe-72', 'Nasi lemak sedap 99!', 'Tr0ub4dor&3xyz']) {
    assert.equal(checkPassword(word, person).ok, true, word)
  }
  assert.equal(checkPassword('blue kettle orbit lemon 7!', person).strength, 2)
})

test('spaces are allowed and a length over 128 is refused', () => {
  assert.equal(checkPassword('correct horse battery 9 staple!', person).ok, true)
  assert.equal(checkPassword('x1y2z3-'.repeat(30), person).ok, false)
})

test('a password needs letters, a number and a special character', () => {
  assert.equal(checkPassword('onlylettersnow', person).ok, false)
  assert.equal(checkPassword('1029384756', person).ok, false)
  assert.equal(checkPassword('lettersand1234', person).ok, false)
  assert.equal(checkPassword('lettersand12@4', person).ok, true)
  const rules = Object.fromEntries(evaluatePassword('lettersand1234', person).map(rule => [rule.id, rule.met]))
  assert.equal(rules.mix, true)
  assert.equal(rules.symbol, false)
})
