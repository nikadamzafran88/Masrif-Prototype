/* The accounts the Overview card can show: the main one, plus the student account that comes with a student card. */
import {accountEnding} from '../../lib/sampleUser.js'
import {readDemo} from '../../lib/demoStorage'
import {idKey} from '../../modules/id/data'
import {studentAccountOf} from '../../modules/id/service'

export const accountKey = 'masrif-selected-account'
const savings = {id: 'savings', name: 'ATLAS Savings Account-i', number: '0000 0000 ' + accountEnding}

export function accountsFor(now = Date.now()) {
  const student = studentAccountOf(readDemo(idKey, {}), now)
  return student
    ? [savings, {id: 'student', name: 'ATLAS Student Account-i', number: student.number, student: true}]
    : [savings]
}
