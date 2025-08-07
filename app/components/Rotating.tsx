"use client";

import { motion } from "framer-motion";
import React from "react";

type RotatingProps = {
  children: React.ReactNode;
  /** Duration in seconds for a full rotation */
  duration?: number;
};

export default function Rotating({ children, duration = 24 }: RotatingProps) {
  // Rotates its children continuously around their center
  return (
    <motion.div
      style={{ transformOrigin: "50% 50%" }}
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, ease: "linear", duration }}
    >
      {children}
    </motion.div>
  );
}


