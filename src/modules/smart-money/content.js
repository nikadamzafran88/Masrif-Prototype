/* SKEB Smart Money: learning content.
   These are sample lessons to show the format. Before launch they need review by Shariah and education advisers.
   Quiz questions list the correct answer as `a` (the index in `o`); the screen shuffles the order. */

export const paths = [
  {
    id: 'budgeting',
    name: 'Budgeting basics',
    blurb: 'Plan your money before you spend it.',
    icon: 'calculator',
    badge: 'budget-path'
  },
  {
    id: 'banking',
    name: 'Islamic banking',
    blurb: 'How Islamic banks and their contracts work.',
    icon: 'account',
    badge: 'banking-path'
  },
  {
    id: 'halal',
    name: 'Halal and haram money',
    blurb: 'Riba, gharar, maysir and honest earning.',
    icon: 'shield',
    badge: 'halal-path'
  },
  {
    id: 'saving',
    name: 'Saving and investing',
    blurb: 'Goals, habits and Shariah-compliant investing.',
    icon: 'rocket',
    badge: 'saving-path'
  }
]

export const lessons = [
  {
    id: 'b1',
    path: 'budgeting',
    title: 'Why budget?',
    minutes: 3,
    body: [
      'A budget is a plan for your money, made before you spend it. It shows where your money goes so you can choose, instead of wondering where it went.',
      'Start by writing down what comes in each month, such as an allowance, a salary or a bursary, and everything that goes out.',
      'Islam encourages moderation and warns against waste (israf). A budget helps you spend on what matters and stay away from debt you cannot carry.'
    ],
    takeaway: 'A budget tells your money where to go.',
    quiz: [
      {
        q: 'What is a budget?',
        o: [
          'A plan for your money made before you spend it',
          'A list of what you spent last year',
          'A loan from the bank'
        ],
        a: 0,
        why: 'A budget is made before the money is spent.'
      },
      {
        q: 'Which of these is income?',
        o: ['Your monthly allowance', 'Your phone bill', 'Your rent'],
        a: 0,
        why: 'Income is money coming in. Bills and rent go out.'
      },
      {
        q: 'Which word means wasteful spending?',
        o: ['Israf', 'Hibah', 'Zakat'],
        a: 0,
        why: 'Israf means waste. A budget helps you avoid it.'
      }
    ]
  },
  {
    id: 'b2',
    path: 'budgeting',
    title: 'Needs, wants and savings',
    minutes: 4,
    body: [
      'A simple rule splits income three ways: about 50% for needs, 30% for wants and 20% for saving or paying off debts. It is a starting point, not a law.',
      'Needs are things you cannot do without, like food, rent and transport to study. Wants are nice to have, like takeaway coffee or a new game.',
      'If your income is small, needs may take more than half. Then protect a small saving first, even RM 10, and trim your wants.'
    ],
    takeaway: 'Pay yourself first, even if the amount is small.',
    quiz: [
      {
        q: 'In the 50/30/20 rule, what does the 20 stand for?',
        o: ['Saving and paying off debts', 'Wants', 'Needs'],
        a: 0,
        why: 'The 20% is set aside for saving or clearing debts.'
      },
      {
        q: 'Which of these is a need?',
        o: ['Daily meals', 'A new game', 'A concert ticket'],
        a: 0,
        why: 'A need is something you cannot do without.'
      },
      {
        q: 'If your income is small, what should you do?',
        o: ['Still save a small amount and trim wants', 'Stop saving completely', 'Borrow to buy wants'],
        a: 0,
        why: 'Even a small amount keeps the saving habit alive.'
      }
    ]
  },
  {
    id: 'b3',
    path: 'budgeting',
    title: 'Build an emergency fund',
    minutes: 4,
    body: [
      'An emergency fund is money set aside for surprises, like a broken phone, a hospital bill or a lost allowance.',
      'A common target is three to six months of basic costs. Students and first-time earners can begin with one month, then grow it.',
      'Keep it somewhere safe and easy to reach, separate from daily spending, so you are not tempted to use it.'
    ],
    takeaway: 'An emergency fund stops a surprise from becoming a debt.',
    quiz: [
      {
        q: 'What is an emergency fund for?',
        o: ['Unexpected costs', 'Holiday shopping', 'Buying the latest phone'],
        a: 0,
        why: 'It is there for surprises, not for planned treats.'
      },
      {
        q: 'A common target is…',
        o: ['Three to six months of basic costs', 'One week of income', 'A year of wants'],
        a: 0,
        why: 'It covers your basic costs while you recover. Students can start with one month.'
      },
      {
        q: 'Where should you keep it?',
        o: ['Separate from daily spending, easy to reach', 'In your wallet for daily use', 'Lent to a friend'],
        a: 0,
        why: 'Separate money is less tempting, and you can still reach it in an emergency.'
      }
    ]
  },

  {
    id: 'b4',
    path: 'budgeting',
    title: 'Track your spending',
    minutes: 3,
    body: [
      'Most people spend more than they think, because small purchases are easy to forget. Tracking means writing down every purchase for a week or a month.',
      'Group what you spent into a few headings, such as food, transport, study and fun. At the end of the week, add each heading up and compare it with your plan.',
      'Look for one or two small leaks, like daily drinks or unused subscriptions. Fixing those is easier than cutting everything.'
    ],
    takeaway: 'What you track, you can control.',
    quiz: [
      {
        q: 'Why track your spending?',
        o: ['To see where your money really goes', 'To spend more', 'To avoid saving'],
        a: 0,
        why: 'You cannot fix a leak you cannot see.'
      },
      {
        q: 'How should you group your spending?',
        o: [
          'Into a few headings such as food, transport and study',
          'Into a separate heading for every item',
          'Not at all'
        ],
        a: 0,
        why: 'A few headings are quick to add up and compare.'
      },
      {
        q: 'What is a good first step after tracking?',
        o: ['Find one or two small leaks to fix', 'Cut everything at once', 'Stop tracking'],
        a: 0,
        why: 'Small changes are easier to keep.'
      }
    ]
  },
  {
    id: 'b5',
    path: 'budgeting',
    title: 'Buy now, pay later and debt',
    minutes: 4,
    body: [
      'Buy now, pay later lets you take something home today and pay over time. It feels easy, but you still owe the full amount, and late fees can add up.',
      'Before you agree, work out the total you will pay, the date of each payment, and what happens if you pay late. If you cannot pay the first month comfortably, do not start.',
      'Many advisers suggest keeping all monthly debt payments below about a third of your income. In Islam, debt is a serious trust, so borrow only what you can repay.'
    ],
    takeaway: 'Borrow only what you can repay, and know the total cost first.',
    quiz: [
      {
        q: 'With buy now, pay later, you…',
        o: ['Still owe the full amount', 'Pay nothing', 'Get the item free'],
        a: 0,
        why: 'It only spreads the payments out. The debt is real.'
      },
      {
        q: 'Before agreeing to a payment plan, check…',
        o: ['The total cost, payment dates and late fees', 'Only the first payment', 'Only the brand'],
        a: 0,
        why: 'These decide what you will really pay.'
      },
      {
        q: 'A common guide for monthly debt payments is…',
        o: ['Below about a third of your income', 'More than half of your income', 'Whatever the shop allows'],
        a: 0,
        why: 'Keeping debt payments lower leaves room for needs and saving.'
      }
    ]
  },

  {
    id: 'k1',
    path: 'banking',
    title: 'How Islamic banks differ',
    minutes: 4,
    body: [
      'Islamic banks follow Shariah rules. The biggest difference is that there is no riba, meaning no interest charged or paid on money lent.',
      'Instead of lending money for a fee, they use contracts based on trade, leasing or partnership, where the bank takes part in real transactions and shares in risk.',
      'A Shariah committee reviews each product to check that it follows the rules.'
    ],
    takeaway: 'Islamic banking is built on trade, leasing and partnership, not on interest.',
    quiz: [
      {
        q: 'What do Islamic banks avoid?',
        o: ['Riba (interest)', 'Savings accounts', 'Receipts'],
        a: 0,
        why: 'Riba, or interest on money lent, is not allowed.'
      },
      {
        q: 'Islamic products are built on…',
        o: ['Trade, leasing or partnership', 'Interest on loans', 'Betting'],
        a: 0,
        why: 'Each product rests on a real sale, lease or partnership.'
      },
      {
        q: 'Who checks that products follow Shariah?',
        o: ['A Shariah committee', 'The customer only', 'A shop owner'],
        a: 0,
        why: 'The committee reviews every product against Shariah rules.'
      }
    ]
  },
  {
    id: 'k2',
    path: 'banking',
    title: 'Common contracts',
    minutes: 5,
    body: [
      'Murabahah is a cost-plus sale. The bank buys an item, tells you its cost and its profit, and sells it to you, often paid in instalments.',
      'Ijarah is leasing. You pay rent to use an asset, and the owner stays responsible for owning it.',
      'Musharakah is a partnership where partners put in money. Profit is shared by an agreed ratio, and loss is shared by each partner’s share of the capital.'
    ],
    takeaway: 'Each contract matches a real exchange: a sale, a lease or a partnership.',
    quiz: [
      {
        q: 'Murabahah is…',
        o: ['A cost-plus sale', 'A lease', 'A gift'],
        a: 0,
        why: 'The bank tells you its cost and profit, then sells to you.'
      },
      {
        q: 'Ijarah is…',
        o: ['Leasing', 'Gambling', 'A donation'],
        a: 0,
        why: 'You pay rent to use an asset that someone else owns.'
      },
      {
        q: 'In musharakah, partners share…',
        o: ['Profit and loss', 'Only profit', 'Nothing'],
        a: 0,
        why: 'Partners share profit by agreement and loss by their capital.'
      }
    ]
  },
  {
    id: 'k3',
    path: 'banking',
    title: 'Reading an Islamic product',
    minutes: 4,
    body: [
      'Before you sign, ask which contract is used, what the total price is, and what happens if you pay late or early.',
      'Look at the full cost: the profit rate, fees and any late charges. Some products treat late charges differently from conventional interest, so read the terms.',
      'Ask the bank to explain anything unclear. It is always fine to ask.'
    ],
    takeaway: 'Know the contract, the total cost and the late-payment terms.',
    quiz: [
      {
        q: 'Before signing, what should you check?',
        o: ['The contract, total cost and late terms', 'Only the logo', 'Nothing'],
        a: 0,
        why: 'These decide what you will really pay.'
      },
      {
        q: 'What if you do not understand a term?',
        o: ['Ask the bank to explain', 'Sign anyway', 'Ignore it'],
        a: 0,
        why: 'It is always fine to ask before you sign.'
      },
      {
        q: 'The total cost includes…',
        o: ['Profit rate and fees', 'Only the item price', 'Only the logo'],
        a: 0,
        why: 'The profit rate and fees add to what you pay.'
      }
    ]
  },

  {
    id: 'k4',
    path: 'banking',
    title: 'Savings accounts: wadiah and mudarabah',
    minutes: 4,
    body: [
      'Wadiah means safekeeping. The bank looks after your money and returns it when you ask. It may give you a gift (hibah) from time to time, but it cannot promise it in advance.',
      'Mudarabah is a partnership between one side who puts in the money and one who manages it. Profit is shared by a ratio agreed at the start.',
      'If there is a loss, the one who put in the money carries it, unless the manager was careless. That is why profit rates on these accounts can change.'
    ],
    takeaway: 'Wadiah keeps your money safe. Mudarabah shares profit and risk.',
    quiz: [
      {
        q: 'Wadiah means…',
        o: ['Safekeeping', 'Leasing', 'Gambling'],
        a: 0,
        why: 'The bank keeps your money safe and returns it on request.'
      },
      {
        q: 'In mudarabah, profit is shared…',
        o: ['By a ratio agreed at the start', 'By chance', 'Never'],
        a: 0,
        why: 'The ratio is agreed before the money is used.'
      },
      {
        q: 'Why can the profit rate on a mudarabah account change?',
        o: ['The profit depends on real results', 'The bank forgets', 'It never changes'],
        a: 0,
        why: 'Profit is shared from what the business actually earns.'
      }
    ]
  },
  {
    id: 'k5',
    path: 'banking',
    title: 'Takaful: sharing the risk',
    minutes: 4,
    body: [
      'Takaful is protection based on mutual help. People pay contributions into a shared fund, and the fund pays members who suffer a covered loss.',
      'Part of each contribution is given as a donation (tabarru) to help other members. An operator manages the fund for a fee, but the fund belongs to the participants.',
      'Always read what is covered, what is left out, and how to claim. Keep your documents ready so a claim is quick.'
    ],
    takeaway: 'Takaful is members helping members, managed by an operator.',
    quiz: [
      {
        q: 'Takaful is based on…',
        o: ['Mutual help', 'Interest', 'Chance'],
        a: 0,
        why: 'Members contribute to a shared fund to help each other.'
      },
      {
        q: 'Who does the shared fund belong to?',
        o: ['The participants', 'The operator only', 'Nobody'],
        a: 0,
        why: 'The operator manages the fund but does not own it.'
      },
      {
        q: 'Before buying a plan, you should read…',
        o: ['What is covered and what is not', 'Only the price', 'Only the brand'],
        a: 0,
        why: 'Exclusions decide whether a claim is paid.'
      }
    ]
  },

  {
    id: 'h1',
    path: 'halal',
    title: 'Riba',
    minutes: 4,
    body: [
      'Riba is an increase on a loan that is fixed in advance. For example, borrowing RM 100 and repaying RM 110 only because time has passed.',
      'Islam prohibits it because it can trap people in debt and rewards the lender without sharing any risk.',
      'Halal profit comes from trade, work and shared risk, not from charging extra on a debt.'
    ],
    takeaway: 'Extra money charged on a loan because of time is riba.',
    quiz: [
      {
        q: 'Which one is riba?',
        o: ['Repaying RM 110 on a RM 100 loan because of time', 'Selling an item at a profit', 'Paying a fair wage'],
        a: 0,
        why: 'The extra is charged only because time has passed.'
      },
      {
        q: 'Halal profit comes from…',
        o: ['Trade, work and shared risk', 'Charging extra on a debt', 'Betting'],
        a: 0,
        why: 'The profit is earned from something real, with risk shared.'
      },
      {
        q: 'Why is riba prohibited?',
        o: ['It can trap people in debt', 'It is hard to count', 'It is complicated'],
        a: 0,
        why: 'The debt can keep growing while the lender takes no risk.'
      }
    ]
  },
  {
    id: 'h2',
    path: 'halal',
    title: 'Gharar and maysir',
    minutes: 4,
    body: [
      'Gharar is excessive uncertainty in a deal, such as selling something you do not own or cannot describe.',
      'Maysir is gambling: winning only because someone else loses, with the outcome left to chance.',
      'Normal business always carries some risk. The rules are about avoiding excessive uncertainty and pure chance.'
    ],
    takeaway: 'Clear terms and fair risk make a halal deal.',
    quiz: [
      {
        q: 'Maysir means…',
        o: ['Gambling', 'Saving', 'Charity'],
        a: 0,
        why: 'Maysir is winning by chance from another person’s loss.'
      },
      {
        q: 'Gharar is…',
        o: ['Excessive uncertainty in a deal', 'A type of gift', 'A tax'],
        a: 0,
        why: 'It means not knowing what you are really agreeing to.'
      },
      {
        q: 'Is all risk prohibited?',
        o: ['No, only excessive uncertainty and pure chance', 'Yes, all risk', 'Only in banks'],
        a: 0,
        why: 'Ordinary business risk is allowed.'
      }
    ]
  },
  {
    id: 'h3',
    path: 'halal',
    title: 'Halal earning and spending',
    minutes: 3,
    body: [
      'Halal income comes from honest work and lawful business. Avoid income from prohibited activities such as gambling or selling alcohol.',
      'Halal spending means paying a fair price, avoiding waste and not buying what is clearly prohibited.',
      'If you think some of your money came from a doubtful source, ask a trusted scholar what to do. Do not guess.'
    ],
    takeaway: 'Earn honestly, spend wisely, and ask when in doubt.',
    quiz: [
      {
        q: 'Which income is halal?',
        o: ['A wage from honest work', 'Winnings from betting', 'Interest on a loan you made'],
        a: 0,
        why: 'It is earned from lawful work.'
      },
      {
        q: 'If you are unsure about a source of money…',
        o: ['Ask a trusted scholar', 'Guess', 'Spend it quickly'],
        a: 0,
        why: 'A scholar can tell you what to do with doubtful money.'
      },
      {
        q: 'Halal spending means…',
        o: ['A fair price and no waste', 'Any price', 'Always buying on credit'],
        a: 0,
        why: 'It means paying fairly and not wasting.'
      }
    ]
  },

  {
    id: 'h4',
    path: 'halal',
    title: 'Zakat basics',
    minutes: 4,
    body: [
      'Zakat is one of the five pillars of Islam. It is a duty on Muslims whose wealth stays above a minimum level, called nisab, for one lunar year, called haul.',
      'For savings and income, the common rate is 2.5% of the eligible amount. The nisab and the rules for each type of wealth are set by the zakat authority, so check the current figures.',
      'Zakat goes to eligible groups, such as the poor and the needy. It is paid through an authorised institution or directly, and a receipt helps you keep a record.'
    ],
    takeaway: 'Zakat is due on wealth above nisab held for a year. Check the current rules.',
    quiz: [
      {
        q: 'Zakat on savings is commonly…',
        o: ['2.5% of the eligible amount', '10% of everything', 'Nothing'],
        a: 0,
        why: 'The common rate on savings is 2.5%.'
      },
      {
        q: 'Nisab is…',
        o: ['The minimum wealth level for zakat', 'A type of gift', 'A tax'],
        a: 0,
        why: 'Zakat is due only when wealth is above nisab.'
      },
      {
        q: 'Who sets the current nisab figure?',
        o: ['The zakat authority', 'A shop owner', 'Your friend'],
        a: 0,
        why: 'The authority publishes the figure, so check it each year.'
      }
    ]
  },
  {
    id: 'h5',
    path: 'halal',
    title: 'Sadaqah and waqf',
    minutes: 3,
    body: [
      'Sadaqah is voluntary giving. You can give at any time, in any amount, and even a smile or a kind act counts as sadaqah.',
      'Waqf is an endowment. The asset, such as a building or a fund, is kept, and its benefit goes on helping people, for example a school library or a well.',
      'Give from lawful money, give with a sincere intention, and prefer a trusted organisation that reports where the money went.'
    ],
    takeaway: 'Sadaqah is voluntary. Waqf keeps the asset and gives the benefit.',
    quiz: [
      {
        q: 'Sadaqah is…',
        o: ['Voluntary giving', 'A fixed yearly duty', 'A loan'],
        a: 0,
        why: 'You can give any time and in any amount.'
      },
      {
        q: 'Waqf means…',
        o: ['An endowment that keeps giving benefit', 'Spending everything at once', 'A bank fee'],
        a: 0,
        why: 'The asset stays and its benefit continues.'
      },
      {
        q: 'When giving, you should choose…',
        o: ['A trusted organisation that reports its work', 'Any stranger who asks', 'Nobody'],
        a: 0,
        why: 'Reports show your gift reached the people it was meant for.'
      }
    ]
  },

  {
    id: 's1',
    path: 'saving',
    title: 'Saving habits and goals',
    minutes: 4,
    body: [
      'Set a goal with a name, an amount and a date, for example RM 600 for a laptop in six months. That is RM 100 a month.',
      'Make saving automatic: move money as soon as you receive it, so you save before you can spend it.',
      'Saving is encouraged when it comes from lawful money and when you also meet your duties, such as zakat and supporting family.'
    ],
    takeaway: 'A clear goal and an automatic habit make saving easier.',
    quiz: [
      {
        q: 'RM 600 in six months is how much a month?',
        o: ['RM 100', 'RM 60', 'RM 300'],
        a: 0,
        why: 'RM 600 divided by 6 months is RM 100.'
      },
      {
        q: 'The best way to save is to…',
        o: ['Save first, spend what is left', 'Save what is left after spending', 'Wait until you have extra'],
        a: 0,
        why: 'Saving first means it happens before the money is gone.'
      },
      {
        q: 'A good goal has…',
        o: ['A name, an amount and a date', 'Only a wish', 'No deadline'],
        a: 0,
        why: 'These let you work out what to save each month.'
      }
    ]
  },
  {
    id: 's2',
    path: 'saving',
    title: 'Shariah-compliant investing basics',
    minutes: 5,
    body: [
      'Investing means putting money into something that may grow, like shares, funds or property, and accepting that it can also fall.',
      'For shares, a Shariah advisory council screens companies. A company is excluded if it mainly earns from prohibited activities, and limits also apply to its debt and interest income.',
      'Islamic funds follow the same screening and report to a Shariah adviser. Check who the adviser is.'
    ],
    takeaway: 'Invest only in what is screened as Shariah-compliant, and know the risk.',
    quiz: [
      {
        q: 'A company that mainly earns from alcohol is…',
        o: ['Excluded', 'Included', 'Preferred'],
        a: 0,
        why: 'Companies earning mainly from prohibited activities are screened out.'
      },
      {
        q: 'Who screens shares for Shariah compliance?',
        o: ['A Shariah advisory council', 'The company alone', 'Any friend'],
        a: 0,
        why: 'The council screens companies against set rules.'
      },
      {
        q: 'Investing means…',
        o: ['Money can grow or fall', 'Money always grows', 'Money is always safe'],
        a: 0,
        why: 'Value can go down as well as up.'
      }
    ]
  },
  {
    id: 's3',
    path: 'saving',
    title: 'Risk, time and spreading your money',
    minutes: 4,
    body: [
      'A higher possible return usually comes with higher risk. Be careful with any offer that promises high returns with no risk.',
      'Time helps: a longer period can smooth out ups and downs. Money you need within a year should not go into risky investments.',
      'Diversify, which means spreading money across different things, so one bad result does not hurt everything. This is education only, not personal advice.'
    ],
    takeaway: 'There are no risk-free high returns. Spread your money and match it to your timeline.',
    quiz: [
      {
        q: 'An offer promises high returns with no risk. You should…',
        o: ['Be careful: it is a warning sign', 'Invest everything', 'Tell friends to join'],
        a: 0,
        why: 'Higher returns normally come with higher risk.'
      },
      {
        q: 'Money you need within a year belongs…',
        o: ['In safe places you can reach easily', 'In risky investments', 'Nowhere'],
        a: 0,
        why: 'There may be no time to recover from a fall.'
      },
      {
        q: 'Diversifying means…',
        o: ['Spreading money across different things', 'Buying only one thing', 'Waiting'],
        a: 0,
        why: 'One bad result then does not hurt everything.'
      }
    ]
  },
  {
    id: 's4',
    path: 'saving',
    title: 'Where to keep your savings',
    minutes: 4,
    body: [
      'Match the place to the purpose. Money for emergencies should be easy to reach, in a normal savings account. Money for a goal on a set date can go where it is locked for a time.',
      'Compare how easy it is to take money out, how the profit is shared or paid, and how much risk you accept. Higher possible returns usually mean you can lose some money.',
      'In Malaysia, many bank deposits are protected up to a limit by PIDM. Check the limit and which products are covered before you rely on it.'
    ],
    takeaway: 'Match where you save to when you will need the money.',
    quiz: [
      {
        q: 'Where should emergency money be?',
        o: ['Somewhere easy to reach', 'Locked for five years', 'In a risky investment'],
        a: 0,
        why: 'You may need it quickly.'
      },
      {
        q: 'Before choosing a place to save, compare…',
        o: ['Access, profit and risk', 'Only the logo', 'Only the colour of the card'],
        a: 0,
        why: 'These decide how well it fits your goal.'
      },
      {
        q: 'Deposit protection such as PIDM…',
        o: ['Covers up to a limit, so check it', 'Covers everything without a limit', 'Does not exist'],
        a: 0,
        why: 'There is a limit, and not every product is covered.'
      }
    ]
  },
  {
    id: 's5',
    path: 'saving',
    title: 'Spot a scam, protect your money',
    minutes: 4,
    body: [
      'Scams often promise high returns with no risk, push you to act fast, or ask for your PIN, password or one-time code. A real bank will never ask for these.',
      'Do not click links in messages from unknown senders. Open the official app yourself, or call the number printed on your bank card.',
      'Before you invest, check that the company is licensed. Bank Negara Malaysia and the Securities Commission publish lists of authorised firms and a warning list. If you think you were scammed, call your bank at once.'
    ],
    takeaway: 'Never share your PIN or code. Check, then act.',
    quiz: [
      {
        q: 'A real bank will…',
        o: [
          'Never ask for your PIN or one-time code',
          'Ask for your PIN by message',
          'Ask for your code to “fix” your account'
        ],
        a: 0,
        why: 'Your PIN and codes are only for you.'
      },
      {
        q: 'A stranger offers high returns with no risk. You should…',
        o: ['Treat it as a warning sign', 'Send the money quickly', 'Share it with friends'],
        a: 0,
        why: 'High returns with no risk is a classic scam sign.'
      },
      {
        q: 'If a message has a link and asks you to act now…',
        o: ['Open the official app yourself instead', 'Click the link', 'Reply with your details'],
        a: 0,
        why: 'Fake links copy real sites to steal your details.'
      }
    ]
  }
]

/* Halal or haram: short everyday cases. answer is Halal, Haram or It depends. */
export const scenarios = [
  {
    id: 'g1',
    text: 'A lender asks for RM 600 back on a RM 500 loan to a friend.',
    answer: 'Haram',
    why: 'Extra fixed on a loan because of time is riba.'
  },
  {
    id: 'g2',
    text: 'A bank buys a house first, then sells it to you at a profit it tells you in advance, paid in instalments.',
    answer: 'Halal',
    why: 'This is a murabahah sale. It works when the bank really owns the house before selling it.'
  },
  {
    id: 'g3',
    text: 'Betting RM 20 with friends on a football match.',
    answer: 'Haram',
    why: 'Winning only because another person loses is maysir, or gambling.'
  },
  {
    id: 'g4',
    text: 'Buying shares in a company screened as Shariah-compliant.',
    answer: 'Halal',
    why: 'Screened companies avoid prohibited activities and keep debt and interest income within limits.'
  },
  {
    id: 'g5',
    text: 'Buying something unseen from a seller who cannot say what it is or how it works.',
    answer: 'It depends',
    why: 'Excessive uncertainty (gharar) makes a deal invalid. A little uncertainty in normal trade is allowed.'
  },
  {
    id: 'g6',
    text: 'Keeping money safe in an account where the bank may give a small gift at its choice.',
    answer: 'Halal',
    why: 'Safekeeping (wadiah) with a gift that is not promised in advance is allowed.'
  },
  {
    id: 'g7',
    text: 'Investing in a company that earns most of its income from selling alcohol.',
    answer: 'Haram',
    why: 'Investing in a business built mainly on prohibited activity is not allowed.'
  },
  {
    id: 'g8',
    text: 'Selling goods online and stating the price, features and delivery time clearly.',
    answer: 'Halal',
    why: 'Clear terms and a fair price make an honest sale.'
  },
  {
    id: 'g9',
    text: 'Using a card that adds a fixed charge on any unpaid balance every month.',
    answer: 'Haram',
    why: 'A fixed charge that grows on an unpaid debt is riba.'
  },
  {
    id: 'g10',
    text: 'Renting a shop from an owner who stays responsible for the building.',
    answer: 'Halal',
    why: 'This is ijarah, a lease. Rent is paid for the use of a real asset.'
  },
  {
    id: 'g11',
    text: 'A stranger online offers a guaranteed 30% return every month.',
    answer: 'Haram',
    why: 'A guaranteed high return with no clear business behind it is a scam sign and has excessive uncertainty (gharar).'
  },
  {
    id: 'g12',
    text: 'You put in money and a partner runs a stall. You agree to share the profit 60:40 before you start.',
    answer: 'Halal',
    why: 'This is a partnership. Profit is shared by an agreed ratio and the loss follows the capital.'
  },
  {
    id: 'g13',
    text: 'Buying a gold ring with the price and weight stated, and paying on the spot.',
    answer: 'Halal',
    why: 'The goods and price are clear, and payment is made at once.'
  },
  {
    id: 'g14',
    text: 'Joining a takaful plan where members pay into a shared fund to help each other.',
    answer: 'Halal',
    why: 'Takaful is based on mutual help, not on interest or chance.'
  },
  {
    id: 'g15',
    text: 'Working as a cashier at a halal restaurant.',
    answer: 'Halal',
    why: 'The work and the business are lawful.'
  },
  {
    id: 'g16',
    text: 'Selling a used phone and hiding a fault you know about.',
    answer: 'Haram',
    why: 'Hiding a known fault is cheating. A sale must be honest.'
  }
]
