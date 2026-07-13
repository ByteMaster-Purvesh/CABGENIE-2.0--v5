import React, { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

const CustomCursor: React.FC = () => {
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  
  // Smooth spring physics for the outer ring
  const springConfig = { damping: 25, stiffness: 200, mass: 0.5 };
  const cursorXSpring = useSpring(cursorX, springConfig);
  const cursorYSpring = useSpring(cursorY, springConfig);

  const [isHovering, setIsHovering] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only run on non-touch devices
    if (window.matchMedia("(hover: none)").matches) return;

    const moveCursor = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      if (!isVisible) setIsVisible(true);
    };

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    window.addEventListener('mousemove', moveCursor);
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    document.documentElement.addEventListener('mouseenter', handleMouseEnter);

    // MutationObserver to track dynamically added clickable elements
    const observeHoverables = () => {
      const handleHoverStart = () => setIsHovering(true);
      const handleHoverEnd = () => setIsHovering(false);
      
      const elements = document.querySelectorAll('a, button, input, textarea, select, [role="button"], .cursor-pointer');
      elements.forEach(el => {
        el.addEventListener('mouseenter', handleHoverStart);
        el.addEventListener('mouseleave', handleHoverEnd);
      });

      return () => {
        elements.forEach(el => {
          el.removeEventListener('mouseenter', handleHoverStart);
          el.removeEventListener('mouseleave', handleHoverEnd);
        });
      };
    };

    let cleanup = observeHoverables();

    const observer = new MutationObserver(() => {
      cleanup();
      cleanup = observeHoverables();
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('mousemove', moveCursor);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      document.documentElement.removeEventListener('mouseenter', handleMouseEnter);
      cleanup();
      observer.disconnect();
    };
  }, [cursorX, cursorY, isVisible]);

  // If it's a touch device, don't render anything
  if (typeof window !== 'undefined' && window.matchMedia("(hover: none)").matches) {
    return null;
  }

  return (
    <>
      {/* The glowing outer sphere/ring that trails behind */}
      <motion.div
        className="fixed top-0 left-0 w-10 h-10 -ml-5 -mt-5 rounded-full border border-primary/40 bg-primary/10 shadow-[0_0_15px_rgba(250,204,21,0.2)] dark:shadow-[0_0_15px_rgba(16,185,129,0.2)] backdrop-blur-[1px] pointer-events-none z-[9999] hidden md:flex items-center justify-center transition-opacity duration-300"
        style={{
          x: cursorXSpring,
          y: cursorYSpring,
          opacity: isVisible ? 1 : 0,
          scale: isHovering ? 1.4 : 1,
        }}
      >
        <motion.div 
          className="w-1.5 h-1.5 bg-primary rounded-full opacity-50"
          animate={{ scale: isHovering ? 0 : 1 }}
          transition={{ duration: 0.2 }}
        />
      </motion.div>
      
      {/* The sharp inner dot that moves exactly with the cursor */}
      <motion.div
        className="fixed top-0 left-0 w-2 h-2 -ml-1 -mt-1 rounded-full bg-primary shadow-[0_0_10px_rgba(250,204,21,0.8)] dark:shadow-[0_0_10px_rgba(16,185,129,0.8)] pointer-events-none z-[9999] hidden md:block"
        style={{
          x: cursorX,
          y: cursorY,
          opacity: isVisible ? (isHovering ? 0 : 1) : 0,
        }}
      />
    </>
  );
};

export default CustomCursor;
