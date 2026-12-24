/* SKEB ID sample content. The student record, library, timetable, results and events are sample data for the prototype.
   In a real launch the school confirms the student, readers belong to each school, and tokens are checked by a server. Money is in sen. */

export const idKey = 'masrif-demo-id'
export const school = {
  name: 'UMPSA',
  programme: 'Bachelor of Computer Science',
  matric: 'CB24000',
  intake: 'Intake 2024',
  faculty: 'FAKULTI KOMPUTERAN',
  campus: 'KAMPUS PEKAN',
  intakeMonth: 'OKTOBER 2024',
  level: 'PRASISWAZAH',
  semester: 'Semester 1',
  session: '2026/2027',
  cardName: 'UNIVERSITI MALAYSIA PAHANG AL-SULTAN ABDULLAH'
}

/* The library's sample shelf. A student card lets you borrow up to five books for two weeks. */
export const books = [
  {id: 'b1', title: 'Clean Code', author: 'Robert C. Martin'},
  {id: 'b2', title: 'Introduction to Algorithms', author: 'Cormen and others'},
  {id: 'b3', title: 'Database System Concepts', author: 'Silberschatz and others'},
  {id: 'b4', title: 'Computer Networking: A Top-Down Approach', author: 'Kurose and Ross'},
  {id: 'b5', title: 'The Design of Everyday Things', author: 'Don Norman'}
]

/* Past results, newest first. Grades and marks are sample data. */
export const results = [
  {
    term: 'Semester 2, 2025/2026',
    subjects: [
      ['CSC1202', 'Data Structures', 'A-', 3],
      ['CSC1204', 'Object Oriented Programming', 'B+', 3],
      ['MAT1202', 'Statistics', 'B', 3],
      ['ISL1202', 'Islamic Civilisation', 'A', 2],
      ['ENG1202', 'Technical English', 'A-', 2]
    ]
  },
  {
    term: 'Semester 1, 2025/2026',
    subjects: [
      ['CSC1101', 'Programming 1', 'A', 3],
      ['CSC1103', 'Computer Organisation', 'B', 3],
      ['MAT1101', 'Calculus', 'B+', 3],
      ['ISL1101', 'Islamic Studies 1', 'A', 2],
      ['ENG1101', 'Academic English', 'B+', 2]
    ]
  }
]

/* A sample week, Monday to Friday. Every class is two hours; the subjects were placed at random. */
export const subjects = {
  PROG: 'Programming 2',
  DB: 'Database Systems',
  ISLM: 'Islamic Studies',
  SE: 'Software Engineering',
  NET: 'Computer Networks',
  MATH: 'Discrete Maths',
  HCI: 'Human Computer Interaction',
  ENG: 'English for Professionals',
  OS: 'Operating Systems',
  WEB: 'Web Development'
}
export const classSlots = [
  ['08:00', '10:00'],
  ['10:00', '12:00'],
  ['14:00', '16:00'],
  ['16:00', '18:00']
]
export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
/* One row per time slot, one column per day; '' is a free slot. */
const week = [
  [
    ['PROG', 'Lab 3'],
    ['NET', 'Lab 1'],
    ['MATH', 'DK 2'],
    ['DB', 'R204'],
    ['ENG', 'R110']
  ],
  [
    ['ISLM', 'Hall B'],
    ['', ''],
    ['WEB', 'Lab 2'],
    ['OS', 'Lab 1'],
    ['', '']
  ],
  [
    ['SE', 'DK 1'],
    ['HCI', 'R204'],
    ['', ''],
    ['PROG', 'Lab 3'],
    ['ISLM', 'Hall B']
  ],
  [
    ['', ''],
    ['DB', 'Lab 2'],
    ['ENG', 'R110'],
    ['', ''],
    ['NET', 'Lab 1']
  ]
]
export const timetable = weekdays.flatMap((_, day) =>
  classSlots.flatMap(([start, end], slot) => {
    const [code, room] = week[slot][day]
    return code
      ? [{id: 'd' + (day + 1) + 's' + (slot + 1), day: day + 1, code, name: subjects[code], room, start, end}]
      : []
  })
)
export const checkInWindow = {before: 15, after: 15}

export const events = [
  {
    id: 'e1',
    name: 'Career talk: working in fintech',
    place: 'Main hall',
    date: '2026-12-12',
    time: '10:00',
    price: 0,
    seats: 120
  },
  {id: 'e2', name: 'Halal food fair', place: 'Student centre', date: '2026-12-14', time: '12:00', price: 0, seats: 300},
  {
    id: 'e3',
    name: 'Hackathon: build for good',
    place: 'Computer lab',
    date: '2026-12-19',
    time: '09:00',
    price: 1500,
    seats: 60
  }
]

export const idStart = {
  credential: null,
  loans: [
    {bookId: 'b1', due: '2026-12-13', renewed: false},
    {bookId: 'b3', due: '2026-12-20', renewed: false}
  ],
  attendance: [],
  registrations: []
}
