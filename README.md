# Modular Web DAW - React Flow Implementation

A browser-based modular Digital Audio Workstation built with React Flow, featuring a node-based interface for audio synthesis and routing.

Demo -> [Web DAW proto](https://reesebowes.com/web-daw/)

## Features

- **React Flow Canvas**: Infinite panning/zooming workspace with grid snapping
- **Device Nodes**: Subtractor Synth, Redrum Drum Machine, Mixer, Reverb, Delay, Distortion, Compressor, Filter, Sampler, and Master Output
- **Visual Routing**: Draggable cables connecting device ports
- **Transport Controls**: Play/Pause/Stop and BPM control
- **Audio Engine**: Web Audio API integration with master volume control
- **Modern UI**: Dark theme with Tailwind CSS
- **Interactive Controls**: Knobs, faders, and drum pads
- **Sequencer**: Step sequencer with drum and melody sequencing
- **Device Browser**: Add new devices to the canvas
- **MIDI Input**: Web MIDI API support
- **Playable Keyboard**: On-screen piano keyboard for synth devices

## Tech Stack

- **React 18** with TypeScript
- **Vite** for build tooling
- **React Flow (@xyflow/react)** for node-based interface
- **Zustand** for state management
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **Web Audio API** for sound generation
- **Web MIDI API** for MIDI input

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Default Patch

The application loads with a default patch featuring:
- Subtractor Synth node with oscillator, filter, and envelope controls
- Redrum Drum Machine node with step sequencer
- 4-Channel Mixer node
- Reverb effect node
- Master Output node
- Pre-connected audio routing

## Usage

- **Pan**: Click and drag the background
- **Zoom**: Scroll wheel to zoom in/out
- **Move Devices**: Click and drag device nodes
- **Connect**: Drag from output ports (right side, blue) to input ports (left side, orange)
- **Disconnect**: Click on a cable and press Delete
- **Transport**: Use play/pause buttons in the top bar
- **Master Volume**: Adjust slider in the bottom taskbar
- **Add Devices**: Use the device browser panel

## Project Structure

```
src/
├── audio/
│   ├── AudioNodeManager.ts    # Web Audio node graph management
│   ├── DrumSamples.ts         # Drum sample definitions
│   ├── MIDIHandler.ts         # Web MIDI API integration
│   ├── MixerEngine.ts         # Mixer audio processing
│   ├── RedrumSamples.ts       # Redrum sample definitions
│   ├── SequencerEngine.ts     # Step sequencer engine
│   └── SubtractorSynth.ts     # Subtractor synthesizer engine
├── components/
│   ├── DAWCanvas/             # React Flow canvas and node components
│   │   ├── nodes/             # Device node components
│   │   │   ├── AdvancedMixerNode.tsx
│   │   │   ├── BaseDeviceNode.tsx
│   │   │   ├── CompressorNode.tsx
│   │   │   ├── DelayNode.tsx
│   │   │   ├── DistortionNode.tsx
│   │   │   ├── DrumsNode.tsx
│   │   │   ├── FilterNode.tsx
│   │   │   ├── MasterNode.tsx
│   │   │   ├── MixerNode.tsx
│   │   │   ├── RedrumNode.tsx
│   │   │   ├── ReverbNode.tsx
│   │   │   ├── SamplerNode.tsx
│   │   │   ├── SubtractorNode.tsx
│   │   │   └── SynthNode.tsx
│   │   ├── DAWCanvas.tsx
│   │   └── useDefaultPatch.ts
│   ├── Desktop/               # Main layout component
│   ├── Device/                # Shared device UI components
│   │   ├── DrumPad.tsx
│   │   ├── Fader.tsx
│   │   ├── Keyboard.tsx
│   │   └── Knob.tsx
│   ├── DeviceBrowser/         # Panel for adding new devices
│   ├── Sequencer/             # Step sequencer components
│   │   ├── DrumSequencer.tsx
│   │   ├── MelodySequencer.tsx
│   │   └── StepSequencer.tsx
│   ├── Taskbar/               # Bottom taskbar with master controls
│   └── Transport/             # Top transport controls
├── stores/
│   ├── audioEngineStore.ts    # Web Audio API state
│   └── settingsStore.ts       # App settings
├── App.tsx
├── main.tsx
└── index.css
```

## Implementation Notes

This project follows the REACT_FLOW_DAW_IMPLEMENTATION.md guide:
- React Flow as main interface
- Custom device nodes with handles
- Snap-to-grid (20px)
- Background grid and minimap
- Default patch loading
- Audio engine initialization
- Transport and master controls

## License

MIT
