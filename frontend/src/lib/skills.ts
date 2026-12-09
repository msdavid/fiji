export type SkillProficiency = 'speak' | 'read' | 'write';

export interface LanguageSkill {
  type: 'language';
  language: string;
  proficiencies: SkillProficiency[];
}

export interface OtherSkill {
  type: 'other';
  value: string;
}

export type Skill = LanguageSkill | OtherSkill;

export const SKILL_PROFICIENCIES: SkillProficiency[] = ['speak', 'read', 'write'];

export const COMMON_LANGUAGES: string[] = [
  'English', 'Mandarin Chinese', 'Cantonese', 'Hokkien', 'Malay', 'Tamil', 'Telugu',
  'Hindi', 'Bengali', 'Urdu', 'Punjabi', 'Gujarati', 'Marathi', 'Nepali', 'Sinhala',
  'Indonesian', 'Tagalog', 'Javanese', 'Vietnamese', 'Thai', 'Burmese', 'Khmer', 'Lao',
  'Japanese', 'Korean', 'Spanish', 'Portuguese', 'French', 'German', 'Italian', 'Dutch',
  'Russian', 'Polish', 'Ukrainian', 'Greek', 'Turkish', 'Standard Arabic', 'Hebrew',
  'Swahili', 'Other',
];

export const isLanguageSkill = (skill: Skill): skill is LanguageSkill => skill.type === 'language';

export const formatSkill = (skill: Skill): string => {
  if (isLanguageSkill(skill)) {
    const proficiencies = skill.proficiencies.length > 0 ? ` (${skill.proficiencies.join(', ')})` : '';
    return `${skill.language}${proficiencies}`;
  }
  return skill.value;
};

/** Converts legacy plain-string skills (pre-structured format) into freeform "other" skills. */
export const normalizeSkills = (raw: unknown): Skill[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map((entry): Skill | null => {
    if (typeof entry === 'string') return { type: 'other', value: entry };
    if (entry && typeof entry === 'object' && 'type' in entry) {
      if (entry.type === 'language' && typeof (entry as any).language === 'string') {
        return {
          type: 'language',
          language: (entry as any).language,
          proficiencies: Array.isArray((entry as any).proficiencies) ? (entry as any).proficiencies : [],
        };
      }
      if (entry.type === 'other' && typeof (entry as any).value === 'string') {
        return { type: 'other', value: (entry as any).value };
      }
    }
    return null;
  }).filter((s): s is Skill => s !== null);
};
