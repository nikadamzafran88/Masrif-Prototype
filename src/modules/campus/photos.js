/* Menu photos. Campus items with their own picture live in ./photos/<item id>.jpg; the ones that match a Market product reuse that photo. */
const own = import.meta.glob('./photos/*.jpg', {eager: true, import: 'default'})
const market = import.meta.glob('../market/photos/*.jpg', {eager: true, import: 'default'})
const byName = (files, name) => files[Object.keys(files).find(path => path.endsWith('/' + name + '.jpg'))]
const shared = {s1a: 'p3', s1b: 'p5', s1d: 'p4', s1e: 'p6', s2a: 'p2', s4c: 'p9', q1a: 'p3', q1b: 'p2', q1c: 'p4'}
const alias = {
  q2a: 's4a',
  q2b: 's4b',
  q2c: 's4e'
} /* the second campus's bookshop uses the first bookshop's pictures */ /* nasi lemak, mee goreng, roti canai, nasi ayam, teh tarik, highlighters */

export const menuPhoto = id =>
  byName(own, id) ||
  (alias[id] ? byName(own, alias[id]) : undefined) ||
  (shared[id] ? byName(market, shared[id]) : undefined)
export const stallPhoto = stall => menuPhoto(stall.menu[0].id)
