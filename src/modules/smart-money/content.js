/* SKEB Smart Money: learning content.
   These are sample lessons to show the format. Before launch they need review by Shariah and education advisers.
   Quiz questions list the correct answer as `a` (the index in `o`); the screen shuffles the order. */

export const paths = [
  {id:'budgeting', name:'Budgeting basics', blurb:'Plan your money before you spend it.', icon:'calculator', badge:'budget-path'},
  {id:'banking', name:'Islamic banking', blurb:'How Islamic banks and their contracts work.', icon:'account', badge:'banking-path'},
  {id:'halal', name:'Halal and haram money', blurb:'Riba, gharar, maysir and honest earning.', icon:'shield', badge:'halal-path'},
  {id:'saving', name:'Saving and investing', blurb:'Goals, habits and Shariah-compliant investing.', icon:'rocket', badge:'saving-path'},
]

export const lessons = [
  {id:'b1', path:'budgeting', title:'Why budget?', minutes:3,
   body:['A budget is a plan for your money, made before you spend it. It shows where your money goes so you can choose, instead of wondering where it went.',
     'Start by writing down what comes in each month, such as an allowance, a salary or a bursary, and everything that goes out.',
     'Islam encourages moderation and warns against waste (israf). A budget helps you spend on what matters and stay away from debt you cannot carry.'],
   takeaway:'A budget tells your money where to go.',
   quiz:[
     {q:'What is a budget?', o:['A plan for your money made before you spend it','A list of what you spent last year','A loan from the bank'], a:0, why:'A budget is made before the money is spent.'},
     {q:'Which of these is income?', o:['Your monthly allowance','Your phone bill','Your rent'], a:0, why:'Income is money coming in. Bills and rent go out.'},
     {q:'Which word means wasteful spending?', o:['Israf','Hibah','Zakat'], a:0, why:'Israf means waste. A budget helps you avoid it.'}]},
  {id:'b2', path:'budgeting', title:'Needs, wants and savings', minutes:4,
   body:['A simple rule splits income three ways: about 50% for needs, 30% for wants and 20% for saving or paying off debts. It is a starting point, not a law.',
     'Needs are things you cannot do without, like food, rent and transport to study. Wants are nice to have, like takeaway coffee or a new game.',
     'If your income is small, needs may take more than half. Then protect a small saving first, even RM 10, and trim your wants.'],
   takeaway:'Pay yourself first, even if the amount is small.',
   quiz:[
     {q:'In the 50/30/20 rule, what does the 20 stand for?', o:['Saving and paying off debts','Wants','Needs'], a:0, why:'The 20% is set aside for saving or clearing debts.'},
     {q:'Which of these is a need?', o:['Daily meals','A new game','A concert ticket'], a:0, why:'A need is something you cannot do without.'},
     {q:'If your income is small, what should you do?', o:['Still save a small amount and trim wants','Stop saving completely','Borrow to buy wants'], a:0, why:'Even a small amount keeps the saving habit alive.'}]},
  {id:'b3', path:'budgeting', title:'Build an emergency fund', minutes:4,
   body:['An emergency fund is money set aside for surprises, like a broken phone, a hospital bill or a lost allowance.',
     'A common target is three to six months of basic costs. Students and first-time earners can begin with one month, then grow it.',
     'Keep it somewhere safe and easy to reach, separate from daily spending, so you are not tempted to use it.'],
   takeaway:'An emergency fund stops a surprise from becoming a debt.',
   quiz:[
     {q:'What is an emergency fund for?', o:['Unexpected costs','Holiday shopping','Buying the latest phone'], a:0, why:'It is there for surprises, not for planned treats.'},
     {q:'A common target is…', o:['Three to six months of basic costs','One week of income','A year of wants'], a:0, why:'It covers your basic costs while you recover. Students can start with one month.'},
     {q:'Where should you keep it?', o:['Separate from daily spending, easy to reach','In your wallet for daily use','Lent to a friend'], a:0, why:'Separate money is less tempting, and you can still reach it in an emergency.'}]},

  {id:'k1', path:'banking', title:'How Islamic banks differ', minutes:4,
   body:['Islamic banks follow Shariah rules. The biggest difference is that there is no riba, meaning no interest charged or paid on money lent.',
     'Instead of lending money for a fee, they use contracts based on trade, leasing or partnership, where the bank takes part in real transactions and shares in risk.',
     'A Shariah committee reviews each product to check that it follows the rules.'],
   takeaway:'Islamic banking is built on trade, leasing and partnership, not on interest.',
   quiz:[
     {q:'What do Islamic banks avoid?', o:['Riba (interest)','Savings accounts','Receipts'], a:0, why:'Riba, or interest on money lent, is not allowed.'},
     {q:'Islamic products are built on…', o:['Trade, leasing or partnership','Interest on loans','Betting'], a:0, why:'Each product rests on a real sale, lease or partnership.'},
     {q:'Who checks that products follow Shariah?', o:['A Shariah committee','The customer only','A shop owner'], a:0, why:'The committee reviews every product against Shariah rules.'}]},
  {id:'k2', path:'banking', title:'Common contracts', minutes:5,
   body:['Murabahah is a cost-plus sale. The bank buys an item, tells you its cost and its profit, and sells it to you, often paid in instalments.',
     'Ijarah is leasing. You pay rent to use an asset, and the owner stays responsible for owning it.',
     'Musharakah is a partnership where partners put in money. Profit is shared by an agreed ratio, and loss is shared by each partner’s share of the capital.'],
   takeaway:'Each contract matches a real exchange: a sale, a lease or a partnership.',
   quiz:[
     {q:'Murabahah is…', o:['A cost-plus sale','A lease','A gift'], a:0, why:'The bank tells you its cost and profit, then sells to you.'},
     {q:'Ijarah is…', o:['Leasing','Gambling','A donation'], a:0, why:'You pay rent to use an asset that someone else owns.'},
     {q:'In musharakah, partners share…', o:['Profit and loss','Only profit','Nothing'], a:0, why:'Partners share profit by agreement and loss by their capital.'}]},
  {id:'k3', path:'banking', title:'Reading an Islamic product', minutes:4,
   body:['Before you sign, ask which contract is used, what the total price is, and what happens if you pay late or early.',
     'Look at the full cost: the profit rate, fees and any late charges. Some products treat late charges differently from conventional interest, so read the terms.',
     'Ask the bank to explain anything unclear. It is always fine to ask.'],
   takeaway:'Know the contract, the total cost and the late-payment terms.',
   quiz:[
     {q:'Before signing, what should you check?', o:['The contract, total cost and late terms','Only the logo','Nothing'], a:0, why:'These decide what you will really pay.'},
     {q:'What if you do not understand a term?', o:['Ask the bank to explain','Sign anyway','Ignore it'], a:0, why:'It is always fine to ask before you sign.'},
     {q:'The total cost includes…', o:['Profit rate and fees','Only the item price','Only the logo'], a:0, why:'The profit rate and fees add to what you pay.'}]},

  {id:'h1', path:'halal', title:'Riba', minutes:4,
   body:['Riba is an increase on a loan that is fixed in advance. For example, borrowing RM 100 and repaying RM 110 only because time has passed.',
     'Islam prohibits it because it can trap people in debt and rewards the lender without sharing any risk.',
     'Halal profit comes from trade, work and shared risk, not from charging extra on a debt.'],
   takeaway:'Extra money charged on a loan because of time is riba.',
   quiz:[
     {q:'Which one is riba?', o:['Repaying RM 110 on a RM 100 loan because of time','Selling an item at a profit','Paying a fair wage'], a:0, why:'The extra is charged only because time has passed.'},
     {q:'Halal profit comes from…', o:['Trade, work and shared risk','Charging extra on a debt','Betting'], a:0, why:'The profit is earned from something real, with risk shared.'},
     {q:'Why is riba prohibited?', o:['It can trap people in debt','It is hard to count','It is complicated'], a:0, why:'The debt can keep growing while the lender takes no risk.'}]},
  {id:'h2', path:'halal', title:'Gharar and maysir', minutes:4,
   body:['Gharar is excessive uncertainty in a deal, such as selling something you do not own or cannot describe.',
     'Maysir is gambling: winning only because someone else loses, with the outcome left to chance.',
     'Normal business always carries some risk. The rules are about avoiding excessive uncertainty and pure chance.'],
   takeaway:'Clear terms and fair risk make a halal deal.',
   quiz:[
     {q:'Maysir means…', o:['Gambling','Saving','Charity'], a:0, why:'Maysir is winning by chance from another person’s loss.'},
     {q:'Gharar is…', o:['Excessive uncertainty in a deal','A type of gift','A tax'], a:0, why:'It means not knowing what you are really agreeing to.'},
     {q:'Is all risk prohibited?', o:['No, only excessive uncertainty and pure chance','Yes, all risk','Only in banks'], a:0, why:'Ordinary business risk is allowed.'}]},
  {id:'h3', path:'halal', title:'Halal earning and spending', minutes:3,
   body:['Halal income comes from honest work and lawful business. Avoid income from prohibited activities such as gambling or selling alcohol.',
     'Halal spending means paying a fair price, avoiding waste and not buying what is clearly prohibited.',
     'If you think some of your money came from a doubtful source, ask a trusted scholar what to do. Do not guess.'],
   takeaway:'Earn honestly, spend wisely, and ask when in doubt.',
   quiz:[
     {q:'Which income is halal?', o:['A wage from honest work','Winnings from betting','Interest on a loan you made'], a:0, why:'It is earned from lawful work.'},
     {q:'If you are unsure about a source of money…', o:['Ask a trusted scholar','Guess','Spend it quickly'], a:0, why:'A scholar can tell you what to do with doubtful money.'},
     {q:'Halal spending means…', o:['A fair price and no waste','Any price','Always buying on credit'], a:0, why:'It means paying fairly and not wasting.'}]},

  {id:'s1', path:'saving', title:'Saving habits and goals', minutes:4,
   body:['Set a goal with a name, an amount and a date, for example RM 600 for a laptop in six months. That is RM 100 a month.',
     'Make saving automatic: move money as soon as you receive it, so you save before you can spend it.',
     'Saving is encouraged when it comes from lawful money and when you also meet your duties, such as zakat and supporting family.'],
   takeaway:'A clear goal and an automatic habit make saving easier.',
   quiz:[
     {q:'RM 600 in six months is how much a month?', o:['RM 100','RM 60','RM 300'], a:0, why:'RM 600 divided by 6 months is RM 100.'},
     {q:'The best way to save is to…', o:['Save first, spend what is left','Save what is left after spending','Wait until you have extra'], a:0, why:'Saving first means it happens before the money is gone.'},
     {q:'A good goal has…', o:['A name, an amount and a date','Only a wish','No deadline'], a:0, why:'These let you work out what to save each month.'}]},
  {id:'s2', path:'saving', title:'Shariah-compliant investing basics', minutes:5,
   body:['Investing means putting money into something that may grow, like shares, funds or property, and accepting that it can also fall.',
     'For shares, a Shariah advisory council screens companies. A company is excluded if it mainly earns from prohibited activities, and limits also apply to its debt and interest income.',
     'Islamic funds follow the same screening and report to a Shariah adviser. Check who the adviser is.'],
   takeaway:'Invest only in what is screened as Shariah-compliant, and know the risk.',
   quiz:[
     {q:'A company that mainly earns from alcohol is…', o:['Excluded','Included','Preferred'], a:0, why:'Companies earning mainly from prohibited activities are screened out.'},
     {q:'Who screens shares for Shariah compliance?', o:['A Shariah advisory council','The company alone','Any friend'], a:0, why:'The council screens companies against set rules.'},
     {q:'Investing means…', o:['Money can grow or fall','Money always grows','Money is always safe'], a:0, why:'Value can go down as well as up.'}]},
  {id:'s3', path:'saving', title:'Risk, time and spreading your money', minutes:4,
   body:['A higher possible return usually comes with higher risk. Be careful with any offer that promises high returns with no risk.',
     'Time helps: a longer period can smooth out ups and downs. Money you need within a year should not go into risky investments.',
     'Diversify, which means spreading money across different things, so one bad result does not hurt everything. This is education only, not personal advice.'],
   takeaway:'There are no risk-free high returns. Spread your money and match it to your timeline.',
   quiz:[
     {q:'An offer promises high returns with no risk. You should…', o:['Be careful: it is a warning sign','Invest everything','Tell friends to join'], a:0, why:'Higher returns normally come with higher risk.'},
     {q:'Money you need within a year belongs…', o:['In safe places you can reach easily','In risky investments','Nowhere'], a:0, why:'There may be no time to recover from a fall.'},
     {q:'Diversifying means…', o:['Spreading money across different things','Buying only one thing','Waiting'], a:0, why:'One bad result then does not hurt everything.'}]},
]

/* Halal or haram: short everyday cases. answer is Halal, Haram or It depends. */
export const scenarios = [
  {id:'g1', text:'A lender asks for RM 600 back on a RM 500 loan to a friend.', answer:'Haram', why:'Extra fixed on a loan because of time is riba.'},
  {id:'g2', text:'A bank buys a house first, then sells it to you at a profit it tells you in advance, paid in instalments.', answer:'Halal', why:'This is a murabahah sale. It works when the bank really owns the house before selling it.'},
  {id:'g3', text:'Betting RM 20 with friends on a football match.', answer:'Haram', why:'Winning only because another person loses is maysir, or gambling.'},
  {id:'g4', text:'Buying shares in a company screened as Shariah-compliant.', answer:'Halal', why:'Screened companies avoid prohibited activities and keep debt and interest income within limits.'},
  {id:'g5', text:'Buying something unseen from a seller who cannot say what it is or how it works.', answer:'It depends', why:'Excessive uncertainty (gharar) makes a deal invalid. A little uncertainty in normal trade is allowed.'},
  {id:'g6', text:'Keeping money safe in an account where the bank may give a small gift at its choice.', answer:'Halal', why:'Safekeeping (wadiah) with a gift that is not promised in advance is allowed.'},
  {id:'g7', text:'Investing in a company that earns most of its income from selling alcohol.', answer:'Haram', why:'Investing in a business built mainly on prohibited activity is not allowed.'},
  {id:'g8', text:'Selling goods online and stating the price, features and delivery time clearly.', answer:'Halal', why:'Clear terms and a fair price make an honest sale.'},
  {id:'g9', text:'Using a card that adds a fixed charge on any unpaid balance every month.', answer:'Haram', why:'A fixed charge that grows on an unpaid debt is riba.'},
  {id:'g10', text:'Renting a shop from an owner who stays responsible for the building.', answer:'Halal', why:'This is ijarah, a lease. Rent is paid for the use of a real asset.'},
]
