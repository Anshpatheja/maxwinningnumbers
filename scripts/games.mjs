// Shared game configuration for maxwinningnumbers.com
export const SITE = {
  name: 'Max Winning Numbers',
  domain: 'https://maxwinningnumbers.com',
  tagline: 'Canadian lottery winning numbers, results and fresh number generators',
};

export const GAMES = [
  {
    id: 'lotto-max', name: 'Lotto Max', region: 'National', operator: 'Interprovincial Lottery Corporation (ILC)',
    pick: 7, pool: 52, bonus: true, bonusLabel: 'Bonus', lines: 4, price: '$6', drawDays: [2, 5],
    drawDaysLabel: 'Tuesday and Friday', csv: 'lotto_max_draws.csv', historySince: 'September 25, 2009', partial: false,
    jackpot: 'Jackpots start at $10 million and can grow to $90 million, with MaxMillions $1 million prizes when the jackpot is $50 million or more.',
    howTo: 'Pick 7 numbers from 1 to 52, or ask for a Quick Pick. Every $6 play gives you 4 sets of numbers. Match all 7 main numbers to win the jackpot; the Bonus number helps win secondary prizes.',
    odds: '1 in 33,446,140 per $6 play (4 lines)',
  },
  {
    id: 'lotto-6-49', name: 'Lotto 6/49', region: 'National', operator: 'Interprovincial Lottery Corporation (ILC)',
    pick: 6, pool: 49, bonus: true, bonusLabel: 'Bonus', lines: 1, price: '$3', drawDays: [3, 6],
    drawDaysLabel: 'Wednesday and Saturday', csv: 'lotto_6_49_draws.csv', historySince: 'June 12, 1982', partial: false,
    goldBall: true,
    jackpot: 'The Classic Draw jackpot is a fixed $5 million. Every play also gets a 10-digit Gold Ball number for a guaranteed $1 million prize or the growing Gold Ball jackpot.',
    howTo: 'Pick 6 numbers from 1 to 49, or ask for a Quick Pick. Each $3 play includes a 10-digit Gold Ball number. Match all 6 main numbers to win the $5 million Classic jackpot.',
    odds: '1 in 13,983,816 per play (Classic Draw)',
  },
  {
    id: 'daily-grand', name: 'Daily Grand', region: 'National', operator: 'Interprovincial Lottery Corporation (ILC)',
    pick: 5, pool: 49, bonus: false, grand: true, bonusLabel: 'Grand Number', lines: 1, price: '$3', drawDays: [1, 4],
    drawDaysLabel: 'Monday and Thursday', csv: 'daily_grand_draws.csv', historySince: 'October 20, 2016', partial: false,
    jackpot: 'Top prize is $1,000 a day for life (or a $7 million lump sum). Second prize is $25,000 a year for life.',
    howTo: 'Pick 5 numbers from 1 to 49 plus 1 Grand Number from 1 to 7, or ask for a Quick Pick. Match all 5 main numbers and the Grand Number to win the top prize.',
    odds: '1 in 13,348,188 per play',
  },
  {
    id: 'ontario-49', name: 'Ontario 49', region: 'Ontario', operator: 'OLG',
    pick: 6, pool: 49, bonus: true, bonusLabel: 'Bonus', lines: 1, price: '$1', drawDays: [3, 6],
    drawDaysLabel: 'Wednesday and Saturday', csv: 'ontario_49_draws.csv', historySince: 'April 7, 2010 (archive)', partial: true,
    jackpot: 'Fixed $2 million jackpot on every draw.',
    howTo: 'Pick 6 numbers from 1 to 49, or ask for a Quick Pick. Match all 6 main numbers to win the $2 million jackpot.',
    odds: '1 in 13,983,816 per play',
  },
  {
    id: 'lottario', name: 'Lottario', region: 'Ontario', operator: 'OLG',
    pick: 6, pool: 45, bonus: true, bonusLabel: 'Bonus', lines: 2, price: '$1', drawDays: [6],
    drawDaysLabel: 'Saturday', csv: 'lottario_draws.csv', historySince: 'April 3, 2010 (archive)', partial: true,
    jackpot: 'Jackpot starts at $250,000 and grows until won, plus an Early Bird $50,000 draw for tickets bought by Friday 11:59 p.m.',
    howTo: 'Pick 6 numbers from 1 to 45. Every $1 play gives you your pick plus a second computer-generated set. Match all 6 main numbers to win the jackpot.',
    odds: '1 in 8,145,060 per set',
  },
  {
    id: 'western-max', name: 'Western Max', region: 'Western Canada', operator: 'Western Canada Lottery Corporation (WCLC)',
    pick: 7, pool: 50, bonus: true, bonusLabel: 'Bonus', lines: 3, price: '$2', drawDays: [2, 5],
    drawDaysLabel: 'Tuesday and Friday', csv: 'western_max_draws.csv', historySince: 'March 1, 2013', partial: false,
    jackpot: '$2 million top prize, plus 14 Western Millions prizes of $1 million each draw.',
    howTo: 'Pick 7 numbers from 1 to 50, or ask for a Quick Pick. Every $2 play gives you 3 sets of numbers. Match all 7 main numbers to win the $2 million top prize.',
    odds: '1 in 33,294,800 per $2 play (3 lines)',
  },
  {
    id: 'western-6-49', name: 'Western 6/49', region: 'Western Canada', operator: 'Western Canada Lottery Corporation (WCLC)',
    pick: 6, pool: 49, bonus: true, bonusLabel: 'Bonus', lines: 1, price: '$1', drawDays: [3, 6],
    drawDaysLabel: 'Wednesday and Saturday', csv: 'western_6_49_draws.csv', historySince: 'February 10, 1999', partial: false,
    jackpot: 'Fixed $2 million jackpot on every draw.',
    howTo: 'Pick 6 numbers from 1 to 49, or ask for a Quick Pick. Match all 6 main numbers to win the $2 million jackpot.',
    odds: '1 in 13,983,816 per play',
  },
  {
    id: 'bc-49', name: 'BC/49', region: 'British Columbia', operator: 'BCLC',
    pick: 6, pool: 49, bonus: true, bonusLabel: 'Bonus', lines: 1, price: '$1', drawDays: [3, 6],
    drawDaysLabel: 'Wednesday and Saturday', csv: 'bc_49_draws.csv', historySince: 'January 29, 1992', partial: false,
    jackpot: 'Fixed $2 million jackpot on every draw.',
    howTo: 'Pick 6 numbers from 1 to 49, or ask for a Quick Pick. Match all 6 main numbers to win the $2 million jackpot.',
    odds: '1 in 13,983,816 per play',
  },
  {
    id: 'quebec-49', name: 'Québec 49', region: 'Québec', operator: 'Loto-Québec',
    pick: 6, pool: 49, bonus: true, bonusLabel: 'Bonus', lines: 1, price: '$1', drawDays: [3, 6],
    drawDaysLabel: 'Wednesday and Saturday', csv: 'quebec_49_draws.csv', historySince: 'October 1, 1997', partial: false,
    jackpot: 'Fixed $2 million jackpot on every draw.',
    howTo: 'Pick 6 numbers from 1 to 49, or ask for a Quick Pick (mise-éclair). Match all 6 main numbers to win the $2 million jackpot.',
    odds: '1 in 13,983,816 per play',
  },
  {
    id: 'atlantic-49', name: 'Atlantic 49', region: 'Atlantic Canada', operator: 'Atlantic Lottery Corporation (ALC)',
    pick: 6, pool: 49, bonus: true, bonusLabel: 'Bonus', lines: 1, price: '$1', drawDays: [3, 6],
    drawDaysLabel: 'Wednesday and Saturday', csv: 'atlantic_49_draws.csv', historySince: 'November 4, 2015 (archive)', partial: true,
    jackpot: '$1 million top prize, plus a Guaranteed Prize draw of $25,649 on every play.',
    howTo: 'Pick 6 numbers from 1 to 49, or ask for a Quick Pick. Match all 6 main numbers to win the $1 million top prize.',
    odds: '1 in 13,983,816 per play',
  },
];

export const HF_BASE = 'https://huggingface.co/datasets/lottizen/canada-lottery-draw-history/resolve/main/';
