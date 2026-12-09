import React from 'react';
import { formatSkill, Skill } from '@/lib/skills';

interface SkillsDisplayProps {
  skills: Skill[] | undefined | null;
}

const SkillsDisplay: React.FC<SkillsDisplayProps> = ({ skills }) => {
  if (!skills || skills.length === 0) return null;
  return (
    <ul className="mt-1 space-y-1">
      {skills.map((skill, index) => (
        <li key={index} className="text-sm text-gray-700 dark:text-gray-300 flex items-center">
          <span className="material-icons text-base mr-2 text-gray-400 dark:text-gray-500">
            {skill.type === 'language' ? 'translate' : 'star'}
          </span>
          {formatSkill(skill)}
        </li>
      ))}
    </ul>
  );
};

export default SkillsDisplay;
