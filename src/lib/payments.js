/* One place for the rules that decide whether a payment may go ahead. Pure, so it can be tested.
   Every module asks canPay() before it spends, instead of writing its own balance message. Money is in sen. */

export const rm = sen => 'RM ' + (sen / 100).toLocaleString('en-MY', {minimumFractionDigits: 2, maximumFractionDigits: 2})

export const balanceReason = balance => 'That is more than your current account balance of ' + rm(balance) + '.'

/* rules: extra checks, each a function returning '' when fine or the reason it is refused (for example a parent's limits). */
export function canPay({amount, balance, rules = []}) {
  if (!Number.isFinite(amount) || amount <= 0) return {ok: false, code: 'amount', reason: 'Enter an amount.'}
  if (amount > balance) return {ok: false, code: 'balance', reason: balanceReason(balance)}
  for (const rule of rules) {
    const reason = rule()
    if (reason) return {ok: false, code: 'rule', reason}
  }
  return {ok: true, code: 'ok', reason: ''}
}
