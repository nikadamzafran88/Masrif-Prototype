/* SKEB ID sample content. The student record, doors, timetable and events are sample data for the prototype.
   In a real launch the school confirms the student, readers belong to each school, and tokens are checked by a server. Money is in sen. */

export const idKey = 'masrif-demo-id'
export const school = {name: 'University of Sample', programme: 'Bachelor of Computer Science', matric: 'UOS-24-0412', intake: 'Intake 2024'}

/* Each door has opening hours in 24-hour time. */
export const doors = [
  {id: 'gate', name: 'Main gate', from: '06:00', to: '22:00', note: 'Open to all students'},
  {id: 'library', name: 'Library', from: '08:00', to: '22:00', note: 'Student ID needed'},
  {id: 'hostel', name: 'Hostel block C', from: '00:00', to: '23:59', note: 'Hostel residents only', residents: true},
]

export const timetable = [
  {id: 'c1', name: 'Programming 2', room: 'Lab 3', start: '08:00', end: '10:00'},
  {id: 'c2', name: 'Islamic Studies', room: 'Hall B', start: '10:30', end: '12:00'},
  {id: 'c3', name: 'Database Systems', room: 'Room 204', start: '14:00', end: '16:00'},
]
export const checkInWindow = {before: 15, after: 15}

export const events = [
  {id: 'e1', name: 'Career talk: working in fintech', place: 'Main hall', date: '2026-12-12', time: '10:00', price: 0, seats: 120},
  {id: 'e2', name: 'Halal food fair', place: 'Student centre', date: '2026-12-14', time: '12:00', price: 0, seats: 300},
  {id: 'e3', name: 'Hackathon: build for good', place: 'Computer lab', date: '2026-12-19', time: '09:00', price: 1500, seats: 60},
]

export const shareFields = [['name', 'Name'], ['role', 'Role'], ['email', 'Email'], ['phone', 'Mobile number'], ['link', 'Link']]
export const sharedWithParent = ['When you check in to a class', 'When you enter the main gate']
export const notSharedWithParent = ['Library and hostel doors', 'Exam passes and event tickets', 'Your business card']

export const idStart = {
  credential: null,
  accessLog: [],
  attendance: [],
  registrations: [],
  card: {share: {name: true, role: true, email: true, phone: false, link: false}, role: 'Student', email: '', phone: '', link: ''},
  shareWithParent: false,
}
