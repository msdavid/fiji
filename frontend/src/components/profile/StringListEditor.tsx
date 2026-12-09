import React from 'react';

const baseInputStyles = "mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm dark:bg-gray-700 dark:text-white";

interface StringListEditorProps {
  items: string[];
  onChange: (items: string[]) => void;
  addLabel?: string;
  placeholder?: string;
}

const StringListEditor: React.FC<StringListEditorProps> = ({ items, onChange, addLabel = 'Add', placeholder }) => {
  const updateItem = (index: number, value: string) => {
    onChange(items.map((item, i) => (i === index ? value : item)));
  };

  const removeItem = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const addItem = () => {
    onChange([...items, '']);
  };

  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <div key={index} className="flex items-center space-x-2">
          <input
            type="text"
            value={item}
            onChange={(e) => updateItem(index, e.target.value)}
            placeholder={placeholder}
            className={`${baseInputStyles} text-sm`}
          />
          <button
            type="button"
            onClick={() => removeItem(index)}
            className="text-red-500 hover:text-red-700 bg-white dark:bg-gray-700 dark:hover:bg-gray-600 rounded-full p-1 leading-none shadow shrink-0"
          >
            <span className="material-icons text-sm">close</span>
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="text-sm py-1.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded-md shadow-sm inline-flex items-center"
      >
        <span className="material-icons mr-1 text-sm">add</span>{addLabel}
      </button>
    </div>
  );
};

export default StringListEditor;
