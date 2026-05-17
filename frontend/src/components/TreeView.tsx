'use client';

import { motion } from 'framer-motion';
import { TreeNode } from '@/types';
import FolderNode from './FolderNode';
import FileNode from './FileNode';

interface TreeViewProps {
  nodes: TreeNode[];
}

export default function TreeView({ nodes }: TreeViewProps) {
  if (!nodes || nodes.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        No tree structure available
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="font-mono text-sm"
    >
      <div className="space-y-1">
        {nodes.map((node, index) => (
          <div key={`${node.name}-${index}`}>
            {node.type === 'folder' ? (
              <FolderNode node={node} depth={0} />
            ) : (
              <FileNode node={node} depth={0} />
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// Made with Bob
