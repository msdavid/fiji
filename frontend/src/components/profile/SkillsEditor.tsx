import React from 'react';
import { COMMON_LANGUAGES, Skill, SkillProficiency, SKILL_PROFICIENCIES, isLanguageSkill } from '@/lib/skills';

const baseInputStyles = "mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white";

interface SkillsEditorProps {
  skills: Skill[];
  onChange: (skills: Skill[]) => void;
}

const SkillsEditor: React.FC<SkillsEditorProps> = ({ skills, onChange }) => {
  const updateSkill = (index: number, updated: Skill) => {
    onChange(skills.map((s, i) => (i === index ? updated : s)));
  };

  const removeSkill = (index: number) => {
    onChange(skills.filter((_, i) => i !== index));
  };

  const addLanguageSkill = () => {
    onChange([...skills, { type: 'language', language: COMMON_LANGUAGES[0], proficiencies: [] }]);
  };

  const addOtherSkill = () => {
    onChange([...skills, { type: 'other', value: '' }]);
  };

  const toggleProficiency = (index: number, proficiency: SkillProficiency) => {
    const skill = skills[index];
    if (!isLanguageSkill(skill)) return;
    const has = skill.proficiencies.includes(proficiency);
    const proficiencies = has
      ? skill.proficiencies.filter((p) => p !== proficiency)
      : [...skill.proficiencies, proficiency];
    updateSkill(index, { ...skill, proficiencies });
  };

  return (
    <div className="space-y-3">
      {skills.map((skill, index) => (
        <div key={index} className="p-3 border border-gray-300 dark:border-gray-600 rounded-md relative bg-gray-50 dark:bg-gray-700/30 shadow-sm">
          <button
            type="button"
            onClick={() => removeSkill(index)}
            className="absolute -top-2 -right-2 text-red-500 hover:text-red-700 bg-white dark:bg-gray-700 dark:hover:bg-gray-600 rounded-full p-0.5 leading-none shadow"
          >
            <span className="material-icons text-sm">close</span>
          </button>
          {isLanguageSkill(skill) ? (
            <div className="space-y-2">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-0.5">Language</label>
                <select
                  value={skill.language}
                  onChange={(e) => updateSkill(index, { ...skill, language: e.target.value })}
                  className={`${baseInputStyles} text-sm`}
                >
                  {COMMON_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>{lang}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Proficiency</label>
                <div className="flex space-x-4">
                  {SKILL_PROFICIENCIES.map((proficiency) => (
                    <label key={proficiency} className="inline-flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skill.proficiencies.includes(proficiency)}
                        onChange={() => toggleProficiency(index, proficiency)}
                        className="h-4 w-4 text-indigo-600 border-gray-300 dark:border-gray-500 rounded focus:ring-indigo-500 dark:bg-gray-600 dark:checked:bg-indigo-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{proficiency}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-0.5">Skill</label>
              <input
                type="text"
                value={skill.value}
                onChange={(e) => updateSkill(index, { ...skill, value: e.target.value })}
                placeholder="e.g., First aid certified"
                className={`${baseInputStyles} text-sm`}
              />
            </div>
          )}
        </div>
      ))}
      <div className="flex space-x-2">
        <button
          type="button"
          onClick={addLanguageSkill}
          className="text-sm py-1.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded-md shadow-sm inline-flex items-center"
        >
          <span className="material-icons mr-1 text-sm">add</span>Add Language
        </button>
        <button
          type="button"
          onClick={addOtherSkill}
          className="text-sm py-1.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded-md shadow-sm inline-flex items-center"
        >
          <span className="material-icons mr-1 text-sm">add</span>Add Other Skill
        </button>
      </div>
    </div>
  );
};

export default SkillsEditor;
