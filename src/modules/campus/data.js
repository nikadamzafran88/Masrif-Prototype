/* SKEB Campus sample content. The stalls, menus, prices and school bills are sample data for the prototype.
   In a real launch merchants are onboarded and approved, prices come from each merchant, and settlement goes to their bank. Money is in sen. */

export const campusKey = 'masrif-demo-campus'
export const myStall = 's1'   /* the stall the Merchant role runs in this prototype */
export const lunchMinute = 12 * 60

const item = (id, name, price, sold = false) => ({id, name, price, sold})

export const stalls = [
  {id: 's1', name: 'Kantin Utama', kind: 'Canteen', icon: 'bag', category: 'Food and drink', from: '07:00', to: '18:00', halal: true, busy: false, place: 'Ground floor, Block A', menu: [
    item('s1a', 'Nasi lemak', 450), item('s1b', 'Mee goreng', 500), item('s1c', 'Ayam goreng set', 750), item('s1d', 'Roti canai', 200), item('s1e', 'Nasi ayam', 650, true)]},
  {id: 's2', name: 'Drinks Corner', kind: 'Drinks', icon: 'cup', category: 'Food and drink', from: '08:00', to: '20:00', halal: true, busy: false, place: 'Student centre', menu: [
    item('s2a', 'Teh tarik', 220), item('s2b', 'Iced Milo', 280), item('s2c', 'Fresh orange juice', 450), item('s2d', 'Mineral water', 100)]},
  {id: 's3', name: 'Satay Corner', kind: 'Night stall', icon: 'cart', category: 'Food and drink', from: '11:00', to: '23:00', halal: true, busy: true, place: 'Hostel block C', menu: [
    item('s3a', 'Satay ayam (10 sticks)', 900), item('s3b', 'Satay daging (10 sticks)', 1200), item('s3c', 'Ketupat', 150)]},
  {id: 's4', name: 'Campus Bookshop', kind: 'Bookshop', icon: 'book', category: 'Books and stationery', from: '09:00', to: '17:00', halal: false, busy: false, place: 'Library arcade', menu: [
    item('s4a', 'A4 notebook', 590), item('s4b', 'Pen set (5)', 690), item('s4c', 'Highlighters (4)', 790), item('s4d', 'Printing, 20 pages', 400), item('s4e', 'USB drive 32GB', 2490)]},
]

export const counterPresets = [300, 500, 1000, 2000]
/* Pickup stages in order; the last three are final. */
export const stages = ['Sent', 'Accepted', 'Preparing', 'Ready']
export const finals = ['Collected', 'Declined', 'Cancelled']
export const stageSeconds = [0, 15, 40, 80]   /* seconds after the order when each stage is reached */

export const campusStart = {
  orders: [],
  menu: {},      /* merchant edits: item id -> {price, sold} */
  lunch: false,  /* demo clock: pretend it is lunchtime */
}
