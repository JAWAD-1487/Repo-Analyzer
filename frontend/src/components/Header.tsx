'use client';

import { motion } from 'framer-motion';
import { Github, Sparkles } from 'lucide-react';

export default function Header() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="text-center py-12 px-4"
    >
      <motion.div
        className="flex items-center justify-center gap-3 mb-4"
        whileHover={{ scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 300 }}
      >
        <div className="relative">
          <Github className="w-12 h-12 text-primary" />
          <motion.div
            className="absolute -top-1 -right-1"
            animate={{
              rotate: [0, 360],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <Sparkles className="w-5 h-5 text-accent" />
          </motion.div>
        </div>
        <h1 className="text-5xl font-bold gradient-text">
          GitHub Repository Analyzer
        </h1>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="text-gray-400 text-lg max-w-2xl mx-auto"
      >
        Analyze any GitHub repository and visualize its structure with AI-powered insights
      </motion.p>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.5 }}
        className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500"
      >
        <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
        <span>Powered by AI</span>
      </motion.div>
    </motion.header>
  );
}

// Made with Bob
