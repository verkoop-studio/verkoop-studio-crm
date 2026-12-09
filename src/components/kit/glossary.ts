/** Short explanations for the figures on the CRM's dashboard, looked up by their label. */
const TERMS: Record<string, string> = {
  "New this week": "Leads created since Monday, against the full week before.",
  "Open pipeline": "The estimated value of every lead that is not won or lost.",
  "Win rate": "Won leads out of every lead closed in the last 90 days.",
  "Needs follow-up": "Open leads with no contact for 7 days or more.",
};
export function explain(term: string): string | undefined {
  return TERMS[term];
}
