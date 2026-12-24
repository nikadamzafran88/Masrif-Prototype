/* A short read for every fund. The organisations and plans described are sample content for the prototype. */
const about = {
  sadaqah:
    'Sadaqah is voluntary giving. There is no set amount or season, so a small gift counts as much as the habit behind it.',
  infaq: 'Infaq means spending for a good purpose. It often supports services a whole community shares.',
  waqf: 'Waqf sets something aside for good. The asset is kept and cared for, and the benefit it produces is what people receive.',
  ramadan: 'Ramadan is the month of fasting. Many people give more then, and charities prepare weeks ahead.',
  qurban:
    'Qurban is the sacrifice made at Aidiladha. The meat is shared, with a large part going to people who need it.',
  mosque:
    'A mosque or surau is where a neighbourhood prays, learns and meets. Its upkeep depends largely on the people around it.'
}

const stories = {
  sd1: [
    'A steady home before anything else',
    'A child who has lost a parent needs more than one good day. School shoes, bus fare and a full pantry matter every month.',
    'This fund plans for the whole school year: uniforms and books first, then groceries for the home that cares for the children.'
  ],
  sd2: [
    'What goes into a food pack',
    'A food pack is planned around how a family actually cooks: rice, oil, eggs, tinned fish and something for breakfast.',
    'Hot meals go to people with no way to cook. Dry packs go to households that can, so nothing is wasted.'
  ],
  sd3: [
    'The small costs that stop a student',
    'Fees get the attention, but a missing textbook or an empty wallet before payday can also push a student off course.',
    'This fund pays for books and gives a monthly allowance, so students can spend their evenings studying.'
  ],
  sd4: [
    'The first week after a flood',
    'When water goes down, families return to mud, spoiled food and broken appliances.',
    'Relief kits come first, then equipment to clean homes. Money is kept ready because floods do not wait for a collection drive.'
  ],
  in1: [
    'Why a community hall matters',
    'A weekend class or a talk needs a room, a teacher and someone to open the door.',
    'This fund covers the hall and the classes, so neighbours can join without paying at the entrance.'
  ],
  in2: [
    'When a bill arrives with the diagnosis',
    'Illness can stop a family earning just as new costs begin.',
    'Help goes to hospital bills, medicine and equipment such as a wheelchair, after the family case has been checked.'
  ],
  in3: [
    'Pooled giving, reviewed together',
    'Many small gifts can do what one person cannot, if someone decides carefully where they go.',
    'This fund gives grants once a quarter and records each one, so members can see what was chosen.'
  ],
  wq1: [
    'Water close to home',
    'Where there is no reliable supply, fetching water takes hours that could go to work or school.',
    'A well needs drilling, a pump and a tank, and later someone to maintain it. The wells stay for the village to use.'
  ],
  wq2: [
    'A shelf of books that stays',
    'A school library gives every pupil the same books, whatever their family can buy.',
    'The waqf pays for shelves, tables and a first collection. The room and its books remain for each new year of pupils.'
  ],
  wq3: [
    'Letting the roof pay the bill',
    'Fans, lights and cooling make electricity one of a mosque steadiest costs.',
    'Solar panels are bought once and keep producing. What the mosque saves can go to classes and care for its roof.'
  ],
  rm1: [
    'Planning a month of iftar',
    'Feeding families at sunset every day takes cooks, ingredients and delivery arranged well before the first fast.',
    'Money is held until Ramadan begins, then spent as meals are served.'
  ],
  rm2: [
    'A basket before the first fast',
    'A basket of staples lets a family begin Ramadan without worrying about the kitchen.',
    'Baskets are packed close to the date, so food arrives fresh.'
  ],
  rm3: [
    'Exams during a fasting month',
    'Some students sit exams while fasting, far from home and short of money.',
    'A bursary helps with meals, transport and materials in those weeks.'
  ],
  qb1: [
    'One animal, many households',
    'A whole goat or sheep is one share, given in one name.',
    'The organiser arranges the animal, its care and the distribution, and reports back after Aidiladha.'
  ],
  qb2: [
    'Sharing a cow',
    'A cow can be shared by seven people, which makes taking part more affordable.',
    'Your share is grouped with six others. The meat goes to families in Malaysia.'
  ],
  qb3: [
    'Qurban that travels',
    'In some communities abroad, meat is rarely on the table.',
    'A partner on the ground arranges the sacrifice and distribution, and sends a report afterwards.'
  ],
  ms1: [
    'Keeping the rain out',
    'A leaking roof damages carpets, wiring and ceilings long before anyone sees the full cost.',
    'Gifts go to the roof first, then to new prayer mats.'
  ],
  ms2: [
    'The bills nobody sees',
    'A surau stays open on water, power and working fans.',
    'This fund covers those running costs and replaces fans as they fail.'
  ],
  ms3: [
    'A better place to take wudhu',
    'The ablution area is used many times a day and wears out quickly.',
    'Repairs make the floor safer, and a clearer sound system helps people follow the sermon.'
  ],
  ms4: [
    'A fresh coat before Ramadan',
    'Paint protects walls as well as brightening them.',
    'The work is done in stages so prayers can continue, followed by new mats.'
  ]
}

export function articleOf(id, type) {
  const [title, ...paragraphs] = stories[id]
  const body = [...paragraphs, about[type]]
  return {title, paragraphs: body, minutes: Math.max(1, Math.round(body.join(' ').split(/\s+/).length / 200))}
}
