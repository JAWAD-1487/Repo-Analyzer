'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Folder, FolderOpen, ChevronRight, ChevronDown } from 'lucide-react';
import { TreeNode } from '@/types';
import FileNode from './FileNode';

interface FolderNodeProps {
  node: TreeNode;
  depth: number;
}

export default function FolderNode({ node, depth }: FolderNodeProps) {
  const [isExpanded, setIsExpanded] = useState(depth < 2);
  const indentWidth = depth * 24;

  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div style={{ paddingLeft: `${indentWidth}px` }}>
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
        className="group"
      >
        <button
          onClick={toggleExpand}
          className="flex items-start gap-3 py-2 px-3 rounded-lg hover:bg-white/5 transition-colors w-full text-left"
        >
          <div className="flex-shrink-0 mt-1 flex items-center gap-1">
            <motion.div
              animate={{ rotate: isExpanded ? 90 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </motion.div>
            {isExpanded ? (
              <FolderOpen className="w-4 h-4 text-yellow-500" />
            ) : (
              <Folder className="w-4 h-4 text-yellow-500" />
            )}
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-mono text-sm font-semibold text-gray-200 break-all">
                {node.name}/
              </span>
              <span className="text-xs text-gray-500">•</span>
              <span className="text-sm text-gray-400 leading-relaxed">
                {node.explanation}
              </span>
            </div>
          </div>
        </button>
      </motion.div>

      <AnimatePresence>
        {isExpanded && node.children && node.children.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            {node.children.map((child, index) => (
              <div key={`${child.name}-${index}`}>
                {child.type === 'folder' ? (
                  <FolderNode node={child} depth={depth + 1} />
                ) : (
                  <FileNode node={child} depth={depth + 1} />
                )}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Made with Bob
