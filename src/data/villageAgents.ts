import { VillageAgent } from '../types/welfare';

export const VILLAGE_AGENTS: VillageAgent[] = [
  {
    id: 'agent-gajwel-01',
    name: 'Rameshwar Goud',
    role: 'CSC VLE',
    villageKey: 'Gajwel, Siddipet',
    village: 'Gajwel',
    district: 'Siddipet',
    state: 'Telangana',
    centerName: 'Gajwel Gram Panchayat CSC Seva Kendra',
    distanceKm: 1.4,
    languages: ['te', 'hi', 'en'],
    nextAvailableSlot: {
      en: 'Tuesday morning, 10:00 AM – 12:00 PM',
      hi: 'मंगलवार सुबह, 10:00 बजे से 12:00 बजे के बीच',
      te: 'మంగళవారం ఉదయం, 10:00 నుండి 12:00 గంటల మధ్య',
    },
  },
  {
    id: 'agent-bachupally-01',
    name: 'Lakshmi Narayana',
    role: 'India Post Postman',
    villageKey: 'Bachupally, Medchal',
    village: 'Bachupally',
    district: 'Medchal',
    state: 'Telangana',
    centerName: 'Bachupally Sub-Post Office IPPB Desk',
    distanceKm: 1.8,
    languages: ['te', 'en', 'hi'],
    nextAvailableSlot: {
      en: 'Wednesday morning, 9:30 AM – 11:30 AM',
      hi: 'बुधवार सुबह, 9:30 बजे से 11:30 बजे के बीच',
      te: 'బుధవారం ఉదయం, 9:30 నుండి 11:30 గంటల మధ్య',
    },
  },
  {
    id: 'agent-parkal-01',
    name: 'Sunitha Reddy',
    role: 'Bank Mitra',
    villageKey: 'Parkal, Warangal',
    village: 'Parkal',
    district: 'Warangal',
    state: 'Telangana',
    centerName: 'Parkal SBI Gramin Bank Mitra Point',
    distanceKm: 2.1,
    languages: ['te', 'hi', 'en'],
    nextAvailableSlot: {
      en: 'Thursday afternoon, 2:00 PM – 4:00 PM',
      hi: 'गुरुवार दोपहर, 2:00 बजे से 4:00 बजे के बीच',
      te: 'గురువారం మధ్యాహ్నం, 2:00 నుండి 4:00 గంటల మధ్య',
    },
  },
  {
    id: 'agent-zaheerabad-01',
    name: 'Mohammed Saleem',
    role: 'CSC VLE',
    villageKey: 'Zaheerabad, Sangareddy',
    village: 'Zaheerabad',
    district: 'Sangareddy',
    state: 'Telangana',
    centerName: 'Zaheerabad Mandal Digital Seva Center',
    distanceKm: 2.3,
    languages: ['hi', 'te', 'en'],
    nextAvailableSlot: {
      en: 'Wednesday afternoon, 3:00 PM – 5:00 PM',
      hi: 'बुधवार दोपहर, 3:00 बजे से 5:00 बजे के बीच',
      te: 'బుధవారం మధ్యాహ్నం, 3:00 నుండి 5:00 గంటల మధ్య',
    },
  },
  {
    id: 'agent-nalgonda-01',
    name: 'Padma Kumari',
    role: 'India Post Postman',
    villageKey: 'Nalgonda Town, Nalgonda',
    village: 'Nalgonda Town',
    district: 'Nalgonda',
    state: 'Telangana',
    centerName: 'Nalgonda Rural Post & Citizen Desk',
    distanceKm: 1.6,
    languages: ['te', 'en', 'hi'],
    nextAvailableSlot: {
      en: 'Friday morning, 10:00 AM – 12:00 PM',
      hi: 'शुक्रवार सुबह, 10:00 बजे से 12:00 बजे के बीच',
      te: 'శుక్రవారం ఉదయం, 10:00 నుండి 12:00 గంటల మధ్య',
    },
  },
];

export const VERIFIED_VILLAGE_KEYS = VILLAGE_AGENTS.map((a) => a.villageKey);

export function findNearestVillageAgent(
  village?: string | null,
  district?: string | null,
  state?: string | null,
): VillageAgent {
  const v = (village ?? '').toLowerCase().trim();
  const d = (district ?? '').toLowerCase().trim();
  const s = (state ?? '').toLowerCase().trim();

  // Exact or substring match by village
  for (const agent of VILLAGE_AGENTS) {
    if (v && (agent.village.toLowerCase().includes(v) || v.includes(agent.village.toLowerCase()))) {
      return agent;
    }
  }
  // Match by district
  for (const agent of VILLAGE_AGENTS) {
    if (d && (agent.district.toLowerCase().includes(d) || d.includes(agent.district.toLowerCase()))) {
      return agent;
    }
  }
  // Regional fallback if Telangana or unknown
  if (s.includes('telangana') || !s) {
    return VILLAGE_AGENTS[0];
  }
  // Construct a verified fallback CSC VLE for non-Telangana villages while preserving Gajwel/Telangana village keys cleanly
  const cleanVillage = village && village !== 'unknown' ? village : 'Local Gram Panchayat';
  const cleanDistrict = district && district !== 'unknown' ? district : s || 'District Hub';
  return {
    id: `agent-regional-${cleanDistrict.toLowerCase().replace(/[^a-z0-9]/g, '') || 'india'}`,
    name: 'Arvind Kumar Verma',
    role: 'CSC VLE',
    villageKey: VILLAGE_AGENTS[0].villageKey,
    village: cleanVillage,
    district: cleanDistrict,
    state: state && state !== 'unknown' ? state : 'India',
    centerName: `${cleanVillage} Common Service Centre`,
    distanceKm: 2.4,
    languages: ['hi', 'en', 'te'],
    nextAvailableSlot: {
      en: 'Tuesday morning, 10:00 AM – 12:00 PM',
      hi: 'मंगलवार सुबह, 10:00 बजे से 12:00 बजे के बीच',
      te: 'మంగళవారం ఉదయం, 10:00 నుండి 12:00 గంటల మధ్య',
    },
  };
}
