import { useEffect, useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import { Nebula } from "./Space";
import { assets } from "./market";
import { tape, live } from "./store";

export default function Boot() {
  const [active, show] = useState(!sessionStorage.cryptoBoot);
  const reduced = useReducedMotion();
  const [index, stage] = useState(0);
  useEffect(() => {
    if (!active) return;
    sessionStorage.cryptoBoot = "1";
    const skip = () => show(false);
    const timers = [
      setTimeout(() => stage(1), 530),
      setTimeout(() => stage(2), 1150),
      setTimeout(skip, reduced ? 300 : 1900),
    ];
    window.addEventListener("keydown", skip);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", skip);
    };
  }, [active, reduced]);
  const captions = [
    (live ? "Live market · Binance · " : "Simulated market · ") +
      assets.length +
      " spot pairs",
    tape.length.toLocaleString("en-US") + " observations loaded",
    "Paper wallet online",
  ];
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="boot"
          className="boot"
          exit={{ opacity: 0, scale: reduced ? 1 : 1.07 }}
          transition={{ duration: reduced ? 0 : 0.32 }}
        >
          <Nebula mini />
          <div className="boot-core">
            <svg className="calibrate" viewBox="0 0 360 360">
              {[170, 160, 129, 119, 103].map((r, i) => (
                <motion.circle
                  key={r}
                  cx="180"
                  cy="180"
                  r={r}
                  fill="none"
                  stroke={i === 1 ? "var(--accent)" : "currentColor"}
                  strokeWidth={[1, 5, 1, 1, 2][i]}
                  strokeDasharray={["2 9", "1 7", "110 69", "2 5", "53 148"][i]}
                  style={{ transformOrigin: "center" }}
                  initial={{ rotate: i * 49, opacity: 0, scale: 0.7 }}
                  animate={{
                    rotate: reduced ? 0 : 180 * (i % 2 ? -1 : 1),
                    opacity: 0.7,
                    scale: 1,
                  }}
                  transition={{ duration: 1.8, ease: "easeOut" }}
                />
              ))}
              <motion.circle
                cx="180"
                cy="180"
                r="143"
                stroke="var(--accent)"
                fill="none"
                strokeWidth="2"
                transform="rotate(-90 180 180)"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: reduced ? 0 : 1.75 }}
              />
            </svg>
            <div className="brand">
              <img src="./pulsar.svg" alt="" />
              PULSAR
            </div>
          </div>
          <div className="boot-msg micro" key={index}>
            {captions[index]}
          </div>
          <button onClick={() => show(false)}>
            Skip intro <kbd>Esc</kbd>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
