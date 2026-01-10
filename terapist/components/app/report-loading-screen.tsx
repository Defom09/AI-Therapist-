'use client';

import { motion } from 'motion/react';
import { Brain, Sparkle } from '@phosphor-icons/react';

export function ReportLoadingScreen() {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-gray-900 via-purple-900/20 to-black backdrop-blur-sm">
      <div className="flex flex-col items-center justify-center space-y-8">
        {/* Animated Brain Icon */}
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 5, -5, 0],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="relative"
        >
          <div className="absolute inset-0 animate-ping rounded-full bg-purple-500/30" />
          <div className="relative rounded-full bg-gradient-to-br from-purple-500 to-blue-500 p-8">
            <Brain size={64} weight="duotone" className="text-white" />
          </div>
        </motion.div>

        {/* Loading Text */}
        <div className="text-center space-y-3">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-semibold text-white"
          >
            Generating Your Report
          </motion.h2>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground max-w-md text-lg"
          >
            Our AI is analyzing your conversation to provide personalized insights...
          </motion.p>
        </div>

        {/* Loading Steps */}
        <div className="space-y-3">
          {[
            { text: 'Analyzing conversation patterns', delay: 0 },
            { text: 'Identifying key insights', delay: 0.5 },
            { text: 'Detecting emotional themes', delay: 1 },
            { text: 'Generating personalized recommendations', delay: 1.5 },
          ].map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: step.delay }}
              className="flex items-center gap-3 text-gray-300"
            >
              <motion.div
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.5, 1, 0.5],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  delay: step.delay,
                }}
              >
                <Sparkle size={20} weight="fill" className="text-purple-400" />
              </motion.div>
              <span>{step.text}</span>
            </motion.div>
          ))}
        </div>

        {/* Progress Bar */}
        <div className="w-64 h-2 bg-gray-800 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{
              duration: 3,
              ease: 'easeInOut',
              repeat: Infinity,
            }}
            className="h-full bg-gradient-to-r from-purple-500 via-blue-500 to-purple-500"
          />
        </div>

        {/* Subtext */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2 }}
          className="text-sm text-gray-400"
        >
          This usually takes 5-10 seconds...
        </motion.p>
      </div>
    </div>
  );
}

