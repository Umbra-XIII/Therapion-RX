import { g } from '../theme.js';

// The CRM KPI tiles are computed live from the patient roster in PatientsCRM;
// campaigns are read from the live `campaigns` table (listCampaigns). This
// CAMPAIGNS seed mirrors what was inserted by seed.sql, kept for reference.
export const CAMPAIGNS = [
  { title: 'Prenatal safety check-in', detail: '1 pregnant member — fetal-safe OTC guidance', color: g.magenta },
  { title: 'Chronic refill nudge', detail: 'Warfarin & thyroid patients due this week', color: g.cyan },
  { title: 'Gold tier reward', detail: '2 members crossed 5,000 pts — unlock discount', color: g.amber },
  { title: 'Seasonal: cold & flu', detail: 'Target analgesic buyers, OTC bundle', color: g.teal },
];

export const TIER_COLOR = { Gold: g.amber, Silver: '#b8c2d9', Bronze: '#ff8c42' };

// Loyalty roster = patients with a tier, ranked by points (live list from the caller).
export const loyaltyMembers = (list) =>
  list.filter((p) => p.tier).sort((a, b) => b.points - a.points);
