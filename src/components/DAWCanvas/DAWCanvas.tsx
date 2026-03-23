import { useCallback, useState, useEffect, useMemo, useRef, createContext, useContext } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Connection,
  addEdge,
  useNodesState,
  useEdgesState,
  NodeTypes,
  NodeProps,
  useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/base.css';

import { SynthNode } from './nodes/SynthNode';
import { MixerNode } from './nodes/MixerNode';
import { AdvancedMixerNode } from './nodes/AdvancedMixerNode';
import { MasterNode } from './nodes/MasterNode';
import { DrumsNode } from './nodes/DrumsNode';
import { ReverbNode } from './nodes/ReverbNode';
import { SamplerNode } from './nodes/SamplerNode';
import { DelayNode } from './nodes/DelayNode';
import { DistortionNode } from './nodes/DistortionNode';
import { FilterNode } from './nodes/FilterNode';
import { CompressorNode } from './nodes/CompressorNode';
import { SubtractorNode } from './nodes/SubtractorNode';
import { RedrumNode } from './nodes/RedrumNode';
import { useDefaultPatch } from './useDefaultPatch';
import { DeviceBrowser } from '../DeviceBrowser/DeviceBrowser';
import { useAudioEngineStore } from '../../stores/audioEngineStore';
import { useSettingsStore } from '../../stores/settingsStore';

// Create context for addDevice function
const AddDeviceContext = createContext<((deviceType: string) => void) | null>(null);

// Hook to use addDevice from context
export const useAddDevice = () => {
  const context = useContext(AddDeviceContext);
  if (!context) {
    throw new Error('useAddDevice must be used within AddDeviceContext.Provider');
  }
  return context;
};

// Inner component that provides addDevice function with viewport awareness AND renders children
const DeviceAdder = ({ setNodes, children }: { setNodes: any; children: React.ReactNode }) => {
  const reactFlowInstance = useReactFlow();

  const addDevice = useCallback((deviceType: string) => {
    const id = `${deviceType}-${Date.now()}`;

    // Try to get viewport-aware position, fallback to simple offset
    let position = { x: 100, y: 100 };

    try {
      const { screenToFlowPosition, getViewport } = reactFlowInstance;

      if (typeof screenToFlowPosition === 'function' && typeof getViewport === 'function') {
        const reactFlowBounds = document.querySelector('.react-flow')?.getBoundingClientRect();

        if (reactFlowBounds) {
          const centerX = reactFlowBounds.width / 2;
          const centerY = reactFlowBounds.height / 2;
          position = screenToFlowPosition({ x: centerX, y: centerY });
        }
      }
    } catch (error) {
      console.log('Using default position, viewport centering not available');
    }

    let nodeData: any = { label: deviceType };

    // Add proper data structure based on device type
    switch (deviceType) {
      case 'synth':
        nodeData = {
          label: 'PolySynth',
          outputs: ['synth-out'],
          parameters: {
            oscWave: 1,
            filterCutoff: 1000,
            envAttack: 0.01,
            envRelease: 0.3,
          },
        };
        break;
      case 'subtractor':
        nodeData = {
          label: 'Subtractor',
          outputs: ['subtractor-out'],
          parameters: {
            // Oscillators
            osc1Wave: 1, osc1Octave: 0, osc1Semi: 0, osc1Cent: 0, osc1KbdTrack: true, osc1Phase: 0,
            osc2Wave: 1, osc2Octave: 0, osc2Semi: -7, osc2Cent: 0, osc2KbdTrack: true, osc2Phase: 0,
            // Mixer
            osc1Level: 0.7, osc2Level: 0.5, noiseLevel: 0, ringMod: 0, fmAmount: 0,
            // Noise
            noiseDecay: 0.5, noiseColor: 0.5,
            // Filters
            filter1Freq: 2000, filter1Res: 1, filter1Type: 3, filter1KbdTrack: 0,
            filter2Freq: 8000, filter2Res: 1, filter2Type: 4, filter2KbdTrack: 0, filterLink: false,
            // Envelopes
            filterEnvAttack: 0.01, filterEnvDecay: 0.3, filterEnvSustain: 0.5, filterEnvRelease: 0.5,
            filterEnvAmount: 0.5, filterEnvInvert: false,
            ampEnvAttack: 0.01, ampEnvDecay: 0.3, ampEnvSustain: 0.7, ampEnvRelease: 0.5,
            modEnvAttack: 0.01, modEnvDecay: 0.3, modEnvSustain: 0.5, modEnvRelease: 0.5,
            // LFOs
            lfo1Rate: 2, lfo1Amount: 0, lfo1Waveform: 0, lfo1Dest: 0,
            lfo2Rate: 4, lfo2Amount: 0, lfo2Waveform: 0, lfo2Dest: 0,
            // Velocity
            velAmp: 0.5, velFM: 0, velFilterEnv: 0, velPhase: 0,
            // Global
            polyphony: 8, portamento: 0,
          },
        };
        break;
      case 'drums':
        nodeData = {
          label: 'Drum Machine',
          outputs: ['drums-out'],
        };
        break;
      case 'redrum':
        nodeData = {
          label: 'Redrum',
          outputs: ['redrum-out'],
        };
        break;
      case 'mixer':
        nodeData = {
          label: '4-Channel Mixer',
          inputs: ['ch1-in', 'ch2-in', 'ch3-in', 'ch4-in'],
          outputs: ['mix-out'],
        };
        break;
      case 'advancedmixer':
        nodeData = {
          label: '14-Channel Mixer',
          inputs: [
            'ch0', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6',
            'ch7', 'ch8', 'ch9', 'ch10', 'ch11', 'ch12', 'ch13'
          ],
          outputs: [
            'output',
            'aux1-send', 'aux2-send', 'aux3-send', 'aux4-send'
          ],
          auxReturns: [
            'aux1-return', 'aux2-return', 'aux3-return', 'aux4-return'
          ],
        };
        break;
      case 'reverb':
        nodeData = {
          label: 'Reverb',
          inputs: ['reverb-in'],
          outputs: ['reverb-out'],
        };
        break;
      case 'master':
        nodeData = {
          label: 'Master',
          inputs: ['master-in'],
          outputs: [],
        };
        break;
      case 'sampler':
        nodeData = {
          label: 'Sampler',
          outputs: ['sampler-out'],
        };
        break;
      case 'delay':
        nodeData = {
          label: 'Delay',
          inputs: ['delay-in'],
          outputs: ['delay-out'],
        };
        break;
      case 'distortion':
        nodeData = {
          label: 'Distortion',
          inputs: ['distortion-in'],
          outputs: ['distortion-out'],
        };
        break;
      case 'filter':
        nodeData = {
          label: 'Filter',
          inputs: ['filter-in'],
          outputs: ['filter-out'],
        };
        break;
      case 'compressor':
        nodeData = {
          label: 'Compressor',
          inputs: ['compressor-in'],
          outputs: ['compressor-out'],
        };
        break;
    }

    const newNode = {
      id,
      type: deviceType === 'synth' ? 'synthesizer' : deviceType,
      position,
      data: nodeData,
      // Ensure new node is on top by giving it the highest z-index
      zIndex: 1000,
    };

    setNodes((nds: any) => [...nds, newNode as any]);
  }, [reactFlowInstance, setNodes]);

  // Provide addDevice through context and render children
  return <AddDeviceContext.Provider value={addDevice}>{children}</AddDeviceContext.Provider>;
};

// Wrapper component for DeviceBrowser that uses the addDevice context
const DeviceBrowserWrapper = ({ showBrowser }: { showBrowser: boolean }) => {
  const addDevice = useAddDevice();

  if (!showBrowser) return null;

  return <DeviceBrowser onAddDevice={addDevice} />;
};

export const DAWCanvas = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [showBrowser, setShowBrowser] = useState(true);
  const reconnectingEdgeRef = useRef<any>(null);
  const connectDevices = useAudioEngineStore((state) => state.connectDevices);
  const disconnectDevices = useAudioEngineStore((state) => state.disconnectDevices);
  const cableStyle = useSettingsStore((state) => state.cableStyle);

  useDefaultPatch(setNodes as any, setEdges as any);

  // Update edge types when cable style changes
  useEffect(() => {
    const edgeType = cableStyle === 'smooth' ? 'default' : cableStyle === 'angular' ? 'step' : 'straight';
    setEdges((eds) => eds.map((edge) => ({
      ...edge,
      type: edgeType,
    })));
  }, [cableStyle, setEdges]);

  const deleteNode = useCallback((nodeId: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
  }, [setNodes]);

  // Create node types with delete handler
  const nodeTypes: NodeTypes = useMemo(() => ({
    synthesizer: (props: NodeProps) => <SynthNode {...props} onDelete={deleteNode} />,
    subtractor: (props: NodeProps) => <SubtractorNode {...props} onDelete={deleteNode} />,
    mixer: (props: NodeProps) => <MixerNode {...props} onDelete={deleteNode} />,
    advancedmixer: (props: NodeProps) => <AdvancedMixerNode {...props} onDelete={deleteNode} />,
    master: (props: NodeProps) => <MasterNode {...props} onDelete={deleteNode} />,
    drums: (props: NodeProps) => <DrumsNode {...props} onDelete={deleteNode} />,
    redrum: (props: NodeProps) => <RedrumNode {...props} onDelete={deleteNode} />,
    reverb: (props: NodeProps) => <ReverbNode {...props} onDelete={deleteNode} />,
    sampler: (props: NodeProps) => <SamplerNode {...props} onDelete={deleteNode} />,
    delay: (props: NodeProps) => <DelayNode {...props} onDelete={deleteNode} />,
    distortion: (props: NodeProps) => <DistortionNode {...props} onDelete={deleteNode} />,
    filter: (props: NodeProps) => <FilterNode {...props} onDelete={deleteNode} />,
    compressor: (props: NodeProps) => <CompressorNode {...props} onDelete={deleteNode} />,
  }), [deleteNode]);

  // Connect audio for existing edges after devices are registered
  useEffect(() => {
    // Wait longer for all devices to register, then connect them
    const timer = setTimeout(() => {
      edges.forEach((edge) => {
        if (edge.source && edge.target) {
          let sourceDeviceId = edge.source;
          let targetDeviceId = edge.target;

          // Handle different input types
          if (edge.targetHandle) {
            // Handle mixer channel inputs
            if (edge.targetHandle.startsWith('ch') && !edge.targetHandle.includes('-in')) {
              // Advanced mixer uses "ch0", "ch1", etc. directly
              targetDeviceId = `${edge.target}-${edge.targetHandle}`;
            }
            // Extract channel number from handles like "ch1-in", "ch2-in" (old 4-channel mixer)
            else if (edge.targetHandle.startsWith('ch') && edge.targetHandle.endsWith('-in')) {
              const chNum = edge.targetHandle.match(/ch(\d+)/)?.[1];
              if (chNum) {
                targetDeviceId = `${edge.target}-ch${parseInt(chNum) - 1}`; // ch1 -> ch0
              }
            }
            // Handle effect inputs (reverb-in, delay-in, distortion-in, filter-in, compressor-in)
            // But NOT master-in (master doesn't have -in suffix)
            else if (edge.targetHandle.endsWith('-in') && edge.targetHandle !== 'master-in') {
              targetDeviceId = `${edge.target}-in`;
            }
          }

          console.log(`Auto-connecting: ${sourceDeviceId} -> ${targetDeviceId}`);
          connectDevices(sourceDeviceId, targetDeviceId);
        }
      });
    }, 1000); // Increased from 500ms to 1000ms

    return () => clearTimeout(timer);
  }, [edges.length]); // Only run when edges count changes (i.e., initial load)

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) => {
        const newEdges = addEdge(params, eds);

        // Actually connect the Web Audio nodes
        if (params.source && params.target) {
          // Determine the actual device IDs to connect
          let sourceDeviceId = params.source;
          let targetDeviceId = params.target;

          // Handle different input types
          if (params.targetHandle) {
            // Handle mixer channel inputs
            if (params.targetHandle.startsWith('ch') && !params.targetHandle.includes('-in')) {
              // Advanced mixer uses "ch0", "ch1", etc. directly
              targetDeviceId = `${params.target}-${params.targetHandle}`;
            }
            // Extract channel number from handles like "ch1-in", "ch2-in" (old 4-channel mixer)
            else if (params.targetHandle.startsWith('ch') && params.targetHandle.endsWith('-in')) {
              const chNum = params.targetHandle.match(/ch(\d+)/)?.[1];
              if (chNum) {
                targetDeviceId = `${params.target}-ch${parseInt(chNum) - 1}`; // ch1 -> ch0
              }
            }
            // Handle effect inputs (reverb-in, delay-in, distortion-in, filter-in, compressor-in)
            // But NOT master-in (master doesn't have -in suffix)
            else if (params.targetHandle.endsWith('-in') && params.targetHandle !== 'master-in') {
              targetDeviceId = `${params.target}-in`;
            }
          }

          console.log(`Connecting audio: ${sourceDeviceId} -> ${targetDeviceId}`);
          connectDevices(sourceDeviceId, targetDeviceId);
        }

        return newEdges;
      });
    },
    [setEdges, connectDevices]
  );

  const onReconnect = useCallback(
    (oldEdge: any, newConnection: Connection) => {
      setEdges((eds) => {
        // Disconnect old edge audio
        if (oldEdge.source && oldEdge.target) {
          let oldSourceId = oldEdge.source;
          let oldTargetId = oldEdge.target;

          if (oldEdge.targetHandle) {
            if (oldEdge.targetHandle.startsWith('ch')) {
              const chNum = oldEdge.targetHandle.match(/ch(\d+)/)?.[1];
              if (chNum) {
                oldTargetId = `${oldEdge.target}-ch${parseInt(chNum) - 1}`;
              }
            } else if (oldEdge.targetHandle.endsWith('-in') && oldEdge.targetHandle !== 'master-in') {
              oldTargetId = `${oldEdge.target}-in`;
            }
          }

          console.log(`Disconnecting old: ${oldSourceId} -> ${oldTargetId}`);
          disconnectDevices(oldSourceId, oldTargetId);
        }

        // If new connection has no target, just remove the edge
        if (!newConnection.target) {
          console.log('Edge dragged to empty space - removing');
          return eds.filter((e) => e.id !== oldEdge.id);
        }

        // Connect new edge audio
        if (newConnection.source && newConnection.target) {
          let newSourceId = newConnection.source;
          let newTargetId = newConnection.target;

          if (newConnection.targetHandle) {
            if (newConnection.targetHandle.startsWith('ch')) {
              const chNum = newConnection.targetHandle.match(/ch(\d+)/)?.[1];
              if (chNum) {
                newTargetId = `${newConnection.target}-ch${parseInt(chNum) - 1}`;
              }
            } else if (newConnection.targetHandle.endsWith('-in') && newConnection.targetHandle !== 'master-in') {
              newTargetId = `${newConnection.target}-in`;
            }
          }

          console.log(`Connecting new: ${newSourceId} -> ${newTargetId}`);
          connectDevices(newSourceId, newTargetId);
        }

        // Update edges - replace old with new
        return eds.filter((e) => e.id !== oldEdge.id).concat({ ...oldEdge, ...newConnection } as any);
      });
    },
    [setEdges, connectDevices, disconnectDevices]
  );

  const onReconnectStart = useCallback(
    (_: any, edge: any) => {
      reconnectingEdgeRef.current = edge;
    },
    []
  );

  const onReconnectEnd = useCallback(
    (_: any, edge: any) => {
      const reconnectingEdge = reconnectingEdgeRef.current;

      if (reconnectingEdge) {
        setTimeout(() => {
          setEdges((eds) => {
            // Check if edge was actually reconnected to a new target
            const wasReconnected = eds.some((e) =>
              e.id === reconnectingEdge.id &&
              (e.target !== reconnectingEdge.target || e.source !== reconnectingEdge.source ||
               e.targetHandle !== reconnectingEdge.targetHandle || e.sourceHandle !== reconnectingEdge.sourceHandle)
            );

            if (!wasReconnected && reconnectingEdge.source && reconnectingEdge.target) {
              // Edge was dropped in empty space - remove it and disconnect audio
              let sourceDeviceId = reconnectingEdge.source;
              let targetDeviceId = reconnectingEdge.target;

              if (reconnectingEdge.targetHandle) {
                if (reconnectingEdge.targetHandle.startsWith('ch')) {
                  const chNum = reconnectingEdge.targetHandle.match(/ch(\d+)/)?.[1];
                  if (chNum) {
                    targetDeviceId = `${reconnectingEdge.target}-ch${parseInt(chNum) - 1}`;
                  }
                } else if (reconnectingEdge.targetHandle.endsWith('-in') && reconnectingEdge.targetHandle !== 'master-in') {
                  targetDeviceId = `${reconnectingEdge.target}-in`;
                }
              }

              console.log(`Disconnecting removed cable: ${sourceDeviceId} -> ${targetDeviceId}`);
              disconnectDevices(sourceDeviceId, targetDeviceId);

              // Remove the edge
              return eds.filter((e) => e.id !== reconnectingEdge.id);
            }

            return eds;
          });
          reconnectingEdgeRef.current = null;
        }, 50);
      } else {
        reconnectingEdgeRef.current = null;
      }
    },
    [setEdges, disconnectDevices]
  );

  const onEdgesDelete = useCallback(
    (deletedEdges: any[]) => {
      deletedEdges.forEach((edge) => {
        if (edge.source && edge.target) {
          let sourceDeviceId = edge.source;
          let targetDeviceId = edge.target;

          if (edge.targetHandle) {
            if (edge.targetHandle.startsWith('ch')) {
              const chNum = edge.targetHandle.match(/ch(\d+)/)?.[1];
              if (chNum) {
                targetDeviceId = `${edge.target}-ch${parseInt(chNum) - 1}`;
              }
            } else if (edge.targetHandle.endsWith('-in') && edge.targetHandle !== 'master-in') {
              targetDeviceId = `${edge.target}-in`;
            }
          }

          console.log(`Deleting edge - disconnecting audio: ${sourceDeviceId} -> ${targetDeviceId}`);
          disconnectDevices(sourceDeviceId, targetDeviceId);
        }
      });
    },
    [disconnectDevices]
  );

  // Handle keyboard shortcuts for deleting edges/nodes
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Delete' || event.key === 'Backspace') {
        setEdges((eds) => {
          // Disconnect selected edges
          eds.forEach((edge) => {
            if (edge.selected && edge.source && edge.target) {
              let sourceDeviceId = edge.source;
              let targetDeviceId = edge.target;

              // Handle different input types
              if (edge.targetHandle) {
                if (edge.targetHandle.startsWith('ch')) {
                  const chNum = edge.targetHandle.match(/ch(\d+)/)?.[1];
                  if (chNum) {
                    targetDeviceId = `${edge.target}-ch${parseInt(chNum) - 1}`;
                  }
                } else if (edge.targetHandle.endsWith('-in') && edge.targetHandle !== 'master-in') {
                  targetDeviceId = `${edge.target}-in`;
                }
              }

              console.log(`Disconnecting audio: ${sourceDeviceId} -> ${targetDeviceId}`);
              disconnectDevices(sourceDeviceId, targetDeviceId);
            }
          });

          return eds.filter((edge) => !edge.selected);
        });
        setNodes((nds) => nds.filter((node) => !node.selected));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setEdges, setNodes, disconnectDevices]);


  const savePatch = useCallback(() => {
    const patch = {
      nodes,
      edges,
      timestamp: Date.now(),
    };
    const patchJson = JSON.stringify(patch, null, 2);
    const blob = new Blob([patchJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `patch-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [nodes, edges]);

  const loadPatch = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const patch = JSON.parse(event.target?.result as string);
          setNodes(patch.nodes);
          setEdges(patch.edges);
        } catch (error) {
          console.error('Failed to load patch:', error);
          alert('Failed to load patch file');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }, [setNodes, setEdges]);

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onReconnect={onReconnect}
        onReconnectStart={onReconnectStart}
        onReconnectEnd={onReconnectEnd}
        onEdgesDelete={onEdgesDelete}
        nodeTypes={nodeTypes}
        fitView
        snapToGrid
        snapGrid={[20, 20]}
        edgesReconnectable={true}
        deleteKeyCode={null}
        defaultEdgeOptions={{
          type: cableStyle === 'smooth' ? 'default' : cableStyle === 'angular' ? 'step' : 'straight',
          animated: false,
          style: { strokeWidth: 2 },
        }}
      >
        <DeviceAdder setNodes={setNodes}>
          <DeviceBrowserWrapper showBrowser={showBrowser} />
          <Background gap={20} size={1} />
          <Controls />
          <MiniMap
            nodeColor={(node) => {
              switch (node.type) {
                case 'synthesizer':
                  return '#3b82f6';
                case 'drums':
                  return '#ef4444';
                case 'redrum':
                  return '#dc2626';
                case 'sampler':
                  return '#9333ea';
                case 'mixer':
                  return '#10b981';
                case 'reverb':
                  return '#6366f1';
                case 'delay':
                  return '#06b6d4';
                case 'distortion':
                  return '#f97316';
                case 'filter':
                  return '#14b8a6';
                case 'compressor':
                  return '#ec4899';
                case 'master':
                  return '#f59e0b';
                default:
                  return '#6b7280';
              }
            }}
            className="bg-theme-surface border border-theme-border rounded"
          />
        </DeviceAdder>
      </ReactFlow>
      <div className="fixed left-4 bottom-12 flex gap-2 z-50">
        <button
          onClick={() => setShowBrowser(!showBrowser)}
          className="bg-gray-800 hover:bg-gray-700 border border-gray-600 text-white px-3 py-1.5 rounded text-[10px] font-medium transition-colors"
        >
          {showBrowser ? 'Hide' : 'Show'} Browser
        </button>
        <button
          onClick={savePatch}
          className="bg-blue-600 hover:bg-blue-500 border border-blue-500 text-white px-3 py-1.5 rounded text-[10px] font-medium transition-colors"
        >
          Save Patch
        </button>
        <button
          onClick={loadPatch}
          className="bg-green-600 hover:bg-green-500 border border-green-500 text-white px-3 py-1.5 rounded text-[10px] font-medium transition-colors"
        >
          Load Patch
        </button>
      </div>
    </div>
  );
};
