import { useEffect } from 'react';
import { Node, Edge } from '@xyflow/react';

export const useDefaultPatch = (
  setNodes: (nodes: Node[]) => void,
  setEdges: (edges: Edge[]) => void
) => {
  useEffect(() => {
    // Start with empty canvas - user can add devices from browser
    setNodes([]);
    setEdges([]);
  }, [setNodes, setEdges]);
};
