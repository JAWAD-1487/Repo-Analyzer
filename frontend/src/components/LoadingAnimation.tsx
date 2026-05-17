'use client';

import { motion } from 'framer-motion';
import { Loader2, Sparkles, Code2, FolderTree } from 'lucide-react';

export default function LoadingAnimation() {
  const icons = [
    { Icon: Code2, delay: 0 },
    { Icon: FolderTree, delay: 0.2 },
    { Icon: Sparkles, delay: 0.4 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="flex flex-col items-center justify-center py-20 px-4"
    >
      <div className="glass rounded-3xl p-12 max-w-md w-full">
        <div className="flex justify-center mb-8">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            className="relative"
          >
            <Loader2 className="w-16 h-16 text-primary" />
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute inset-0 rounded-full bg-primary/20 blur-xl"
            />
          </motion.div>
        </div>

        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold text-white mb-2">
            Analyzing Repository
          </h3>
          <p className="text-gray-400">
            This may take a moment while we process your repository...
          </p>
        </div>

        <div className="flex justify-center gap-4 mb-8">
          {icons.map(({ Icon, delay }, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay,
                duration: 0.5,
                repeat: Infinity,
                repeatType: 'reverse',
                repeatDelay: 1,
              }}
            >
              <Icon className="w-8 h-8 text-secondary" />
            </motion.div>
          ))}
        </div>

        <div className="space-y-3">
          {[
            'Cloning repository...',
            'Scanning file structure...',
            'Analyzing with AI...',
          ].map((text, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.3 }}
              className="flex items-center gap-3 text-sm text-gray-400"
            >
              <motion.div
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  delay: index * 0.3,
                }}
                className="w-2 h-2 rounded-full bg-primary"
              />
              {text}
            </motion.div>
          ))}
        </div>

        <motion.div
          className="mt-8 h-1 bg-surface rounded-full overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <motion.div
            className="h-full bg-gradient-to-r from-primary via-secondary to-accent"
            animate={{
              x: ['-100%', '100%'],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{ width: '50%' }}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}

// Made with Bob
