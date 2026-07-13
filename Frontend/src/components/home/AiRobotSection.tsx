import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, OrbitControls } from '@react-three/drei';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { CabGenieRobot3D } from './CabGenieRobot3D';

export const AiRobotSection = () => {
  return (
    <section className="relative w-full bg-[#0a0a0b] text-white min-h-[90vh] flex flex-col justify-center overflow-hidden font-sans border-y border-border/10">
      {/* Subtle Grid Background */}
      <div 
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Ambient Glowing Orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="absolute bottom-1/4 right-1/4 w-[30rem] h-[30rem] bg-amber-600/10 rounded-full blur-[150px] pointer-events-none z-0" />
      
      {/* Horizontal & Vertical crossing lines mimicking the screenshot */}
      <div className="absolute left-[33%] top-0 bottom-0 w-[1px] bg-white/5 z-0 hidden lg:block" />
      <div className="absolute left-[66%] top-0 bottom-0 w-[1px] bg-white/5 z-0 hidden lg:block" />
      <div className="absolute top-[20%] left-0 right-0 h-[1px] bg-white/5 z-0 hidden lg:block" />
      <div className="absolute top-[80%] left-0 right-0 h-[1px] bg-white/5 z-0 hidden lg:block" />

      {/* Main Content Container */}
      <div className="relative z-10 container mx-auto px-6 py-20 flex flex-col lg:flex-row items-center justify-between h-full min-h-[700px]">
        
        {/* Left Content */}
        <div className="flex-1 w-full lg:w-1/3 flex flex-col justify-end lg:pb-20 pt-10 order-2 lg:order-1">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="max-w-md"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 mb-6 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-semibold tracking-widest text-white/80 uppercase">The Future of Transit</span>
            </div>
            
            <div className="relative inline-block mb-6">
              {/* Glowing gradient border effect */}
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-primary via-yellow-500 to-amber-600 opacity-60 blur-lg"></div>
              <div className="relative bg-[#050505]/90 backdrop-blur-xl px-8 py-6 rounded-2xl border border-white/10 shadow-2xl">
                <h2 className="text-4xl md:text-6xl font-black text-white leading-tight tracking-tight">
                  Premium
                  <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-amber-400">
                    AI Rides
                  </span>
                </h2>
              </div>
            </div>

            <p className="text-muted-foreground leading-relaxed text-lg font-medium border-l-2 border-primary/50 pl-4">
              Meet your ultimate personalized travel companion. CABGENIE's state-of-the-art AI assistant learns your preferences, understands natural voice commands, and curates a flawless luxury experience tailored entirely to you.
            </p>
          </motion.div>
        </div>

        {/* Center Canvas (3D Robot) */}
        <div className="flex-1 w-full lg:w-1/3 h-[400px] lg:h-[500px] relative order-1 lg:order-2 pointer-events-auto z-20 flex flex-col justify-center items-center">
          <Canvas camera={{ position: [0, 0, 6], fov: 45 }} className="w-full h-full cursor-grab active:cursor-grabbing">
            <ambientLight intensity={0.5} />
            <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={1.5} />
            <pointLight position={[-10, -10, -10]} intensity={0.5} />
            <Environment preset="city" />
            
            <CabGenieRobot3D />
            
            {/* Allow users to rotate the robot manually if they drag it */}
            <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 1.5} minPolarAngle={Math.PI / 3} />
          </Canvas>
          
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-center pointer-events-none opacity-50">
             <p className="text-[10px] text-white/60 font-medium mb-1 uppercase tracking-widest">Scroll / Drag</p>
             <ArrowDown className="w-4 h-4 text-primary mx-auto animate-bounce" />
          </div>
        </div>

        {/* Right Content */}
        <div className="flex-1 w-full lg:w-1/3 flex flex-col justify-center h-full order-3 z-10 pt-10 lg:pt-0 gap-6">
          
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="group relative bg-white/5 backdrop-blur-md border border-white/10 p-6 rounded-2xl hover:bg-white/10 transition-all cursor-default"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
            <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-3">
              <span className="p-2 bg-primary/20 rounded-lg text-primary">🎙️</span>
              Voice-First Intelligence
            </h3>
            <p className="text-sm text-white/60 leading-relaxed">
              Ditch the complex menus. Speak naturally in your native language to book, modify, or track your ride instantly. The AI engages in a continuous, bi-directional conversation until your needs are perfectly met.
            </p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="group relative bg-white/5 backdrop-blur-md border border-white/10 p-6 rounded-2xl hover:bg-white/10 transition-all cursor-default"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
            <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-3">
              <span className="p-2 bg-amber-500/20 rounded-lg text-amber-500">✨</span>
              Hyper-Personalized
            </h3>
            <p className="text-sm text-white/60 leading-relaxed">
              CABGENIE goes beyond just finding a car. It analyzes traffic patterns, remembers your favorite luxury models, preferred routes, and even climate control preferences to deliver a bespoke journey.
            </p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="group relative bg-white/5 backdrop-blur-md border border-white/10 p-6 rounded-2xl hover:bg-white/10 transition-all cursor-default"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
            <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-3">
              <span className="p-2 bg-white/10 rounded-lg text-white">🛡️</span>
              Total Tracking Control
            </h3>
            <p className="text-sm text-white/60 leading-relaxed">
              Once confirmed, your AI concierge seamlessly transitions you to a live tracking dashboard. Monitor your driver's approach in real-time with absolute transparency and peace of mind.
            </p>
          </motion.div>

        </div>

      </div>
    </section>
  );
};
