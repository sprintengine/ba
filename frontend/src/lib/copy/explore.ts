/** Words a customer sees when they look for a business. How we write: docs/writing.md. */

/** The heading, and what search engines show. */
export const explorePage = {
  title: "Find a business near you",
  body: "Find something to book near you, from physios and salons to car washes and music lessons.",
  cityTitle: (city: string) => `Book local businesses in ${city}`,
  cityBody: (place: string) => `Physios, salons, barbers, car washes and more in ${place}.`,
  categoryTitle: (businesses: string, city: string) => `${businesses} in ${city}`,
  categoryBody: (businesses: string, place: string) => `Find ${businesses} in ${place}.`,
  pitch: "See free times, prices and offers, and book online.",
  county: (city: string, county: string) => `${city}, Co. ${county}`,
  loading: "Loading",
};

export const placeNotFound = {
  title: "We don't have that place yet",
  body: "Try another town or city.",
  action: "Search all of Ireland",
};

export const exploreSearch = {
  label: "Search businesses and services",
  example: "Search physio, haircut, car wash…",
  clear: "Clear search",
  categories: "Categories",
  allCategories: "All",
};

export const exploreLocation = {
  label: "City",
  everywhere: "All of Ireland",
  near: "Near you",
  choose: "Choose a city",
  search: "Search cities…",
  noMatch: "We don't have a city by that name yet.",
  nearMe: "Near me",
  dismiss: "Close",
  errors: {
    denied: "Your browser isn't sharing your location. Turn it on in your browser settings, or pick a city.",
    unavailable: "We couldn't work out where you are. Pick a city instead.",
    timeout: "Finding your location took too long. Try again, or pick a city.",
    unsupported: "Your browser can't share your location. Pick a city instead.",
  },
};

export const exploreFilters = {
  title: "Filters",
  active: (count: number) => `Filters (${count} on)`,
  body: "The results change as you choose.",
  showResults: "Show results",
  clearAll: "Clear filters",
  clear: "Clear",
  times: "Free times",
  anyTime: "Any time",
  today: "Today",
  thisWeek: "This week",
  minPrice: "Lowest price",
  maxPrice: "Highest price",
  anyPrice: "Any",
  maxTooLow: "This can't be less than the lowest price",
  deals: "Has offers",
  dealsHelp: "Times that cost less than usual.",
  distance: "Distance",
  within: (km: number) => `Within ${km} km`,
};

export const exploreResults = {
  // Above the results
  businesses: "Businesses",
  acrossIreland: (businesses: string) => `${businesses} across Ireland`,
  nearYou: (km: number) => `Within ${km} km of you`,
  nearCity: (km: number, city: string) => `Within ${km} km of ${city}`,
  yourArea: "your area",
  loading: "Loading results",
  count: (results: number) => (results === 1 ? "1 result" : `${results} results`),
  countMore: (results: string) => `${results}, and there are more`,
  showMore: "Show more",

  // One business
  from: (price: string) => `from ${price}`,
  nextTimes: "Next free times",
  nextTimesOn: (day: string) => `Next free times · ${day}`,
  noTimes: "No free times in the next few days",
  deals: "Offers",
  moreDeals: (count: number) => `+${count} more`,
  noBusinesses: "No businesses yet",
  businessCount: (count: number) => (count === 1 ? "1 business" : `${count} businesses`),

  // Nothing found
  empty: "Nothing found",
  emptySearch: "No business matches your search.",
  emptyEverywhere: "There are no businesses here yet. Check back soon.",
  emptySearchNearYou: (km: number) => `Nothing within ${km} km of you matches your search.`,
  emptyNearYou: (km: number) => `There are no businesses within ${km} km of you yet.`,
  emptySearchNearCity: (km: number, city: string) =>
    `Nothing within ${km} km of ${city} matches your search.`,
  emptyNearCity: (km: number, city: string) => `There are no businesses within ${km} km of ${city} yet.`,
  clearFilters: "Clear filters",
  widen: (km: number) => `Search within ${km} km`,
  searchIreland: "Search all of Ireland",

  // Errors
  failed: "We couldn't load the results",
  moreFailed: "We couldn't load more results.",
  tooMany: "You've searched a lot in a short time",
  tooManyBody: "Wait a few seconds, then try again. We've kept your filters.",
  badFilters: "Those filters don't work together",
  resetFilters: "Reset filters",
};
