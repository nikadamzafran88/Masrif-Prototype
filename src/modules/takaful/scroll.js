/* After a failed step, bring the first problem into view. */
export const showFirstError = () =>
  requestAnimationFrame(() => document.querySelector('.tk-field-error')?.scrollIntoView({block: 'center'}))
