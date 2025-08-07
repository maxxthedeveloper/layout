"use client";

import React from "react";
import { motion } from "framer-motion";
import PixelRing from "./PixelRing";

/**
 * GridPixelRing - A smaller version of PixelRing designed to fit in a grid cell
 * Features a rotating pixel ring that scales nicely within grid constraints
 */
export default function GridPixelRing() {
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <motion.div
        style={{ transformOrigin: "50% 50%" }}
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, ease: "linear", duration: 20 }}
      >
        <PixelRing
          size={80}
          radius={30}
          tileSize={4}
          tiles={24}
          gapStartDeg={45}
          gapSweepDeg={60}
          backgroundFill={null}
        />
      </motion.div>
    </div>
  );
}

