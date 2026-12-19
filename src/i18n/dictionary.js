// Malay dictionary: English text -> Malay. Entries with {} match any text in that spot, and {1}, {2} put it back.
const files = import.meta.glob('./ms/*.js', {eager: true})
export default Object.assign({}, ...Object.values(files).map(file => file.default))
