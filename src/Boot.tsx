import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
export default function Boot() {
  const [active, show] = useState(!sessionStorage.booted);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!active) return;
    sessionStorage.booted = "1";
    const skip = () => show(false);
    const timer = setTimeout(skip, reduced ? 350 : 1550);
    window.addEventListener("keydown", skip);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, [active, reduced]);
  if (!active) return null;
  return (
    <div className="boot">
      <div className="brand">
        <img src="./pulsar.svg" />
        PULSAR
      </div>
      <div className="load">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: reduced ? 0 : 1.45 }}
        />
      </div>
      <span className="micro">Initializing simulated market</span>
      <button onClick={() => show(false)}>Skip intro</button>
    </div>
  );
}
