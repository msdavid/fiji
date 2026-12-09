import React from 'react';
import { format, parseISO, isValid } from 'date-fns';
import { Training } from '@/lib/trainings';

interface TrainingsDisplayProps {
  trainings: Training[] | undefined | null;
}

const TrainingsDisplay: React.FC<TrainingsDisplayProps> = ({ trainings }) => {
  if (!trainings || trainings.length === 0) return null;
  return (
    <ul className="mt-1 space-y-1">
      {trainings.map((training, index) => {
        const parsed = training.completionDate ? parseISO(training.completionDate) : null;
        const dateDisplay = parsed && isValid(parsed) ? format(parsed, 'PPP') : training.completionDate;
        return (
          <li key={index} className="text-sm text-gray-700 dark:text-gray-300 flex items-center">
            <span className="material-icons text-base mr-2 text-gray-400 dark:text-gray-500">verified</span>
            {training.name} <span className="text-gray-500 dark:text-gray-400 ml-1">(completed {dateDisplay})</span>
          </li>
        );
      })}
    </ul>
  );
};

export default TrainingsDisplay;
