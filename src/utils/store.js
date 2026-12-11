export const STATUSES = ["Pending", "Assigned", "In Progress", "Resolved", "Closed"];
export const OPEN_STATUSES = ["Pending", "Assigned", "In Progress"];
export const homePath = (role) => `/${role}-dashboard`;

/* ---------- Simple keyword triage ---------- */
const CATEGORIES = [
  ["Plumbing", /\b(leak\w*|water|pipe\w*|toilet|faucet|tap|drain\w*|clog\w*|sink|shower|flood\w*)\b/],
  ["Electrical", /\b(electric\w*|power|outlet\w*|socket\w*|light\w*|wiring|breaker|spark\w*|bulb)\b/],
  ["HVAC", /\b(aircon|air con|ac|heater|ventilation|cooling|fan)\b/],
  ["Pest Control", /\b(cockroach\w*|rats?|ants?|pests?|termite\w*|mosquito\w*|bugs?)\b/],
  ["Noise", /\b(noise|noisy|loud|music|party|karaoke)\b/],
  ["Security", /\b(lock\w*|door|theft|stolen|cctv|security|break-?in|key\w*)\b/],
  ["Cleanliness", /\b(trash|garbage|smell\w*|dirty|odor|waste)\b/],
];
const HIGH = /\b(fire|spark\w*|flood\w*|gas|burst|smoke|urgent|emergency|exposed|no water|no power|stolen|break-?in)\b/;
const LOW = /\b(paint|minor|cosmetic|scratch\w*|small|whenever)\b/;

export function analyze(text) {
  const t = text.toLowerCase();
  const category = (CATEGORIES.find(([, re]) => re.test(t)) || ["General"])[0];
  const priority = HIGH.test(t) ? "High" : LOW.test(t) ? "Low" : "Medium";
  return { category, priority };
}

export const fmt = (iso) =>
  new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
