
import React from 'react';

type AspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';

const RATIOS: { value: AspectRatio, label: string }[] = [
    { value: '1:1', label: 'Square' },
    { value: '16:9', label: 'Landscape' },
    { value: '9:16', label: 'Portrait' },
    { value: '4:3', label: 'Standard' },
    { value: '3:4', label: 'Vertical' },
];

interface AspectRatioSelectorProps {
  selectedRatio: AspectRatio;
  onSelectRatio: (ratio: AspectRatio) => void;
}

const AspectRatioSelector: React.FC<AspectRatioSelectorProps> = ({ selectedRatio, onSelectRatio }) => {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-300 mb-2">Aspect Ratio</h3>
      <div className="grid grid-cols-5 gap-2">
        {RATIOS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => onSelectRatio(value)}
            className={`flex flex-col items-center justify-center p-2 rounded-md transition-colors duration-200 border ${
              selectedRatio === value
                ? 'bg-orange-500/20 border-orange-500 text-orange-400'
                : 'bg-gray-800/50 border-gray-700 hover:border-gray-500 text-gray-400'
            }`}
            aria-pressed={selectedRatio === value}
            title={`${label} (${value})`}
          >
            <div className={`aspect-ratio-icon aspect-ratio-${value.replace(':', '-')}`}></div>
            <span className="text-xs mt-1">{value}</span>
          </button>
        ))}
      </div>
      <style>{`
        .aspect-ratio-icon {
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .aspect-ratio-icon::before {
            content: '';
            display: block;
            background: currentColor;
            border-radius: 2px;
            transition: all 0.2s ease-in-out;
        }
        .aspect-ratio-1-1::before { width: 18px; height: 18px; }
        .aspect-ratio-16-9::before { width: 22px; height: 12.375px; }
        .aspect-ratio-9-16::before { width: 12.375px; height: 22px; }
        .aspect-ratio-4-3::before { width: 20px; height: 15px; }
        .aspect-ratio-3-4::before { width: 15px; height: 20px; }
      `}</style>
    </div>
  );
};

export default AspectRatioSelector;
