/* SKEB Campus sample content. The stalls, menus, prices and school bills are sample data for the prototype.
   In a real launch merchants are onboarded and approved, prices come from each merchant, and settlement goes to their bank. Money is in sen. */

export const campusKey = 'masrif-demo-campus'
export const myStall = 's1' /* the stall the Merchant role runs in this prototype */
export const lunchMinute = 12 * 60
/* The sample campus. A real launch reads the centre and radius from the student's school record. */
export const campusSite = {name: 'UMPSA', lat: 3.5437, lng: 103.4289, radius: 600}

const item = (id, name, price, sold = false) => ({id, name, price, sold})

export const stalls = [
  {
    id: 's1',
    name: 'Kantin Utama',
    kind: 'Canteen',
    icon: 'bag',
    category: 'Food and drink',
    from: '07:00',
    to: '18:00',
    halal: true,
    busy: false,
    place: 'Ground floor, Block A',
    menu: [
      item('s1a', 'Nasi lemak', 450),
      item('s1b', 'Mee goreng', 500),
      item('s1c', 'Ayam goreng set', 750),
      item('s1d', 'Roti canai', 200),
      item('s1e', 'Nasi ayam', 650, true)
    ]
  },
  {
    id: 's2',
    name: 'Drinks Corner',
    kind: 'Drinks',
    icon: 'cup',
    category: 'Food and drink',
    from: '08:00',
    to: '20:00',
    halal: true,
    busy: false,
    place: 'Student centre',
    menu: [
      item('s2a', 'Teh tarik', 220),
      item('s2b', 'Iced Milo', 280),
      item('s2c', 'Fresh orange juice', 450),
      item('s2d', 'Mineral water', 100)
    ]
  },
  {
    id: 's3',
    name: 'Satay Corner',
    kind: 'Night stall',
    icon: 'cart',
    category: 'Food and drink',
    from: '11:00',
    to: '23:00',
    halal: true,
    busy: true,
    place: 'Hostel block C',
    menu: [
      item('s3a', 'Satay ayam (10 sticks)', 900),
      item('s3b', 'Satay daging (10 sticks)', 1200),
      item('s3c', 'Ketupat', 150)
    ]
  },
  {
    id: 's4',
    name: 'Campus Bookshop',
    kind: 'Bookshop',
    icon: 'book',
    category: 'Books and stationery',
    from: '09:00',
    to: '17:00',
    halal: false,
    busy: false,
    place: 'Library arcade',
    menu: [
      item('s4a', 'A4 notebook', 590),
      item('s4b', 'Pen set (5)', 690),
      item('s4c', 'Highlighters (4)', 790),
      item('s4d', 'Printing, 20 pages', 400),
      item('s4e', 'USB drive 32GB', 2490)
    ]
  }
]

export const counterPresets = [300, 500, 1000, 2000]
/* Pickup stages in order; the last three are final. */
export const stages = ['Sent', 'Accepted', 'Preparing', 'Ready']
export const finals = ['Collected', 'Declined', 'Cancelled']
export const stageSeconds = [0, 15, 40, 80] /* seconds after the order when each stage is reached */

export const campusStart = {
  orders: [],
  menu: {} /* merchant edits: item id -> {price, sold} */,
  lunch: false /* demo clock: pretend it is lunchtime */,
  place: '' /* demo location: '' uses the real one; 'on' (my campus), 'other' (the other campus) or 'off' pretends */,
  demoStudent: false /* demo: treat me as a university student without a confirmed SKEB ID */
}

/* The campuses on the prototype. A student's own university is the one that matches their SKEB ID; at another campus they can use
   that campus's shops too. Everything here is sample data. */
const polytechnic = {
  id: 'pts',
  name: 'Politeknik Sample',
  lat: 3.0733,
  lng: 101.5185,
  radius: 600,
  stalls: [
    {
      id: 's5',
      name: 'Kafe Seri',
      kind: 'Cafe',
      icon: 'cup',
      category: 'Food and drink',
      from: '08:00',
      to: '19:00',
      halal: true,
      busy: false,
      place: 'Student plaza',
      menu: [item('q1a', 'Nasi lemak', 450), item('q1b', 'Teh tarik', 220), item('q1c', 'Roti canai', 200)]
    },
    {
      id: 's6',
      name: 'Kedai Buku Seri',
      kind: 'Bookshop',
      icon: 'book',
      category: 'Books and stationery',
      from: '09:00',
      to: '17:00',
      halal: false,
      busy: false,
      place: 'Library block',
      menu: [item('q2a', 'A4 notebook', 590), item('q2b', 'Pen set (5)', 690), item('q2c', 'USB drive 32GB', 2490)]
    }
  ]
}
export const campuses = [{...campusSite, id: 'uos', stalls}, polytechnic]
export const allStalls = campuses.flatMap(campus => campus.stalls)

/* Where each stall sits, for the directions link. Sample positions around each campus centre. */
const near = (site, north, east) => ({
  lat: Number((site.lat + north).toFixed(6)),
  lng: Number((site.lng + east).toFixed(6))
})
export const stallPlaces = {
  s1: near(campusSite, 0.0007, -0.0009),
  s2: near(campusSite, -0.0003, 0.0002),
  s3: near(campusSite, 0.001, 0.001),
  s4: near(campusSite, -0.001, 0.0006),
  s5: near(polytechnic, 0.0005, 0.0004),
  s6: near(polytechnic, -0.0006, -0.0003)
}
