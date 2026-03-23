import { Music, Drum, Sliders, Volume2, Waves, FileAudio, Clock, Zap, Filter, Minimize2 } from 'lucide-react';

interface DeviceBrowserProps {
  onAddDevice: (type: string) => void;
}

const devices = [
  { type: 'synth', name: 'Synth', icon: Music, color: 'bg-blue-600 hover:bg-blue-500' },
  { type: 'subtractor', name: 'Subtractor', icon: Music, color: 'bg-violet-600 hover:bg-violet-500' },
  { type: 'drums', name: 'Drums', icon: Drum, color: 'bg-red-600 hover:bg-red-500' },
  { type: 'redrum', name: 'Redrum', icon: Drum, color: 'bg-rose-700 hover:bg-rose-600' },
  { type: 'sampler', name: 'Sampler', icon: FileAudio, color: 'bg-purple-600 hover:bg-purple-500' },
  { type: 'mixer', name: 'Mixer 4ch', icon: Sliders, color: 'bg-green-600 hover:bg-green-500' },
  { type: 'advancedmixer', name: 'Mixer 14ch', icon: Sliders, color: 'bg-emerald-600 hover:bg-emerald-500' },
  { type: 'reverb', name: 'Reverb', icon: Waves, color: 'bg-indigo-600 hover:bg-indigo-500' },
  { type: 'delay', name: 'Delay', icon: Clock, color: 'bg-cyan-600 hover:bg-cyan-500' },
  { type: 'distortion', name: 'Distortion', icon: Zap, color: 'bg-orange-600 hover:bg-orange-500' },
  { type: 'filter', name: 'Filter', icon: Filter, color: 'bg-teal-600 hover:bg-teal-500' },
  { type: 'compressor', name: 'Compressor', icon: Minimize2, color: 'bg-pink-600 hover:bg-pink-500' },
  { type: 'master', name: 'Master', icon: Volume2, color: 'bg-gray-600 hover:bg-gray-500' },
];

export const DeviceBrowser = ({ onAddDevice }: DeviceBrowserProps) => {
  return (
    <div className="fixed left-4 top-20 bg-gray-900 border border-gray-700 rounded shadow-xl p-2 z-50">
      <div className="text-[9px] text-gray-400 uppercase font-bold mb-2 px-1">
        Devices
      </div>
      <div className="flex flex-col gap-1">
        {devices.map((device) => (
          <button
            key={device.type}
            onClick={() => onAddDevice(device.type)}
            className={`flex items-center gap-2 px-2 py-1.5 rounded text-white text-[10px] font-medium transition-colors ${device.color}`}
          >
            <device.icon size={14} />
            <span>{device.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
