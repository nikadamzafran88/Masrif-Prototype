import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {lessons, paths, scenarios} from '../src/modules/smart-money/content.js'
import {lessonIcons} from '../src/modules/smart-money/lessonIcons.js'

test('every path has at least five lessons and every lesson belongs to a path', () => {
  for (const path of paths) assert.ok(lessons.filter(lesson => lesson.path === path.id).length >= 5, path.id)
  for (const lesson of lessons)
    assert.ok(
      paths.some(path => path.id === lesson.path),
      lesson.id
    )
})

test('lesson ids are unique and each lesson has an icon', () => {
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, lessons.length)
  for (const lesson of lessons) assert.ok(lessonIcons[lesson.id], 'icon for ' + lesson.id)
})

test('each lesson has a body, a takeaway and a quiz with a valid answer', () => {
  for (const lesson of lessons) {
    assert.ok(lesson.body.length >= 3 && lesson.takeaway && lesson.minutes > 0, lesson.id)
    assert.ok(lesson.quiz.length >= 3, lesson.id + ' needs three questions')
    for (const question of lesson.quiz) {
      assert.ok(question.o.length >= 3 && question.o[question.a], lesson.id + ': ' + question.q)
      assert.ok(question.why, lesson.id + ': ' + question.q)
    }
  }
})

test('the halal or haram game has enough cases and valid answers', () => {
  assert.ok(scenarios.length >= 16)
  assert.equal(new Set(scenarios.map(item => item.id)).size, scenarios.length)
  for (const item of scenarios) assert.ok(['Halal', 'Haram', 'It depends'].includes(item.answer), item.id)
})

test('every lesson, quiz and case has a Malay translation', async () => {
  const folder = new URL('../src/i18n/ms/', import.meta.url)
  const dictionary = {}
  for (const name of readdirSync(folder).filter(file => file.endsWith('.js')))
    Object.assign(dictionary, (await import(new URL(name, folder))).default)
  const missing = []
  const need = text => {
    if (text && !(text in dictionary)) missing.push(text)
  }
  for (const lesson of lessons) {
    need(lesson.title)
    lesson.body.forEach(need)
    need(lesson.takeaway)
    for (const question of lesson.quiz) {
      need(question.q)
      question.o.forEach(need)
      need(question.why)
    }
  }
  for (const item of scenarios) {
    need(item.text)
    need(item.why)
  }
  assert.deepEqual(missing, [])
})
