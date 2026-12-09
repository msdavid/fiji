import React from 'react';
import { Training } from '@/lib/trainings';

const baseInputStyles = "mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white";

interface TrainingsEditorProps {
  trainings: Training[];
  onChange: (trainings: Training[]) => void;
}

const TrainingsEditor: React.FC<TrainingsEditorProps> = ({ trainings, onChange }) => {
  const updateTraining = (index: number, updated: Training) => {
    onChange(trainings.map((t, i) => (i === index ? updated : t)));
  };

  const removeTraining = (index: number) => {
    onChange(trainings.filter((_, i) => i !== index));
  };

  const addTraining = () => {
    onChange([...trainings, { name: '', completionDate: '' }]);
  };

  return (
    <div className="space-y-3">
      {trainings.map((training, index) => (
        <div key={index} className="p-3 border border-gray-300 dark:border-gray-600 rounded-md relative bg-gray-50 dark:bg-gray-700/30 shadow-sm">
          <button
            type="button"
            onClick={() => removeTraining(index)}
            className="absolute -top-2 -right-2 text-red-500 hover:text-red-700 bg-white dark:bg-gray-700 dark:hover:bg-gray-600 rounded-full p-0.5 leading-none shadow"
          >
            <span className="material-icons text-sm">close</span>
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-0.5">Training</label>
              <input
                type="text"
                value={training.name}
                onChange={(e) => updateTraining(index, { ...training, name: e.target.value })}
                placeholder="e.g., CPR Certification"
                className={`${baseInputStyles} text-sm`}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-0.5">Completion Date</label>
              <input
                type="date"
                value={training.completionDate}
                onChange={(e) => updateTraining(index, { ...training, completionDate: e.target.value })}
                className={`${baseInputStyles} text-sm`}
              />
            </div>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={addTraining}
        className="text-sm py-1.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded-md shadow-sm inline-flex items-center"
      >
        <span className="material-icons mr-1 text-sm">add</span>Add Training
      </button>
    </div>
  );
};

export default TrainingsEditor;
