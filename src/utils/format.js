const prizeFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/** Formats a prize pool in US dollars, for example 1250000 → "$1,250,000". */
export const formatPrize = (amount) => prizeFormat.format(amount);
