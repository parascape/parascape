import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Loading } from '@/components/ui/loading';
import { analytics } from '@/lib/analytics';
import { Power, Zap, TrendingUp, Building2 } from 'lucide-react';

export const Hero = () => {
  const navigate = useNavigate();
  const [isLoaded, setIsLoaded] = useState(false);

  const handleGetStarted = () => {
    // Track the button click
    analytics.track({
      name: 'cta_click',
      properties: {
        location: 'hero',
        button_text: 'Boot Up My Business',
        destination: '/contact',
      },
    });

    // Navigate to contact page with a smooth scroll to top first
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });

    navigate('/contact', {
      state: {
        fromHero: true,
      },
    });
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        when: 'beforeChildren',
        staggerChildren: 0.2,
        duration: 0.8,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: 'easeOut',
      },
    },
  };

  const bootUpVariants = {
    hidden: { opacity: 0, scale: 0.8, y: 20 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.8,
        ease: 'easeOut',
      },
    },
  };

  return (
    <div className="relative flex min-h-[90vh] items-center justify-center overflow-hidden bg-transparent md:min-h-screen">
      {/* Animated background elements */}
      <div className="absolute inset-0">
        <div className="absolute top-20 left-20 w-32 h-32 bg-parascape-green/10 rounded-full blur-3xl animate-green-pulse"></div>
        <div className="absolute bottom-20 right-20 w-40 h-40 bg-parascape-green/5 rounded-full blur-3xl animate-green-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/4 w-24 h-24 bg-parascape-green/8 rounded-full blur-2xl animate-green-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(62,207,142,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(62,207,142,0.03)_1px,transparent_1px)] bg-[size:50px_50px]"></div>

      <motion.div
        className="relative mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 md:py-24 lg:px-8 text-center"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Main heading with boot up concept */}
        <motion.div
          variants={bootUpVariants}
          className="mb-8 flex items-center justify-center space-x-3"
        >
          <Power className="h-12 w-12 text-parascape-green animate-pulse" />
          <h1 className="text-4xl font-bold text-white sm:text-5xl md:text-6xl lg:text-7xl">
            Parascape
          </h1>
        </motion.div>

        <motion.h2
          variants={itemVariants}
          className="mb-6 text-2xl font-light text-gray-300 sm:text-3xl md:text-4xl lg:text-5xl"
        >
          <span className="text-parascape-green font-semibold">Boot Up</span> Your Local Business
        </motion.h2>

        <motion.p
          variants={itemVariants}
          className="mx-auto mb-12 max-w-4xl text-lg leading-relaxed text-gray-400 sm:text-xl md:mb-16 md:text-2xl"
        >
          When you turn on Parascape, your business might as well be getting a complete digital reboot. 
          We're the essential startup catalyst that transforms local businesses into digital powerhouses.
        </motion.p>

        {/* Feature highlights */}
        <motion.div
          variants={itemVariants}
          className="mb-12 grid grid-cols-1 gap-6 sm:grid-cols-3 md:mb-16"
        >
          <div className="flex flex-col items-center space-y-3 rounded-lg bg-gray-800/50 p-6 backdrop-blur-sm border border-gray-700/50">
            <Zap className="h-8 w-8 text-parascape-green" />
            <h3 className="text-lg font-semibold text-white">Instant Power</h3>
            <p className="text-sm text-gray-400 text-center">Lightning-fast digital transformation</p>
          </div>
          
          <div className="flex flex-col items-center space-y-3 rounded-lg bg-gray-800/50 p-6 backdrop-blur-sm border border-gray-700/50">
            <Building2 className="h-8 w-8 text-parascape-green" />
            <h3 className="text-lg font-semibold text-white">Local Focus</h3>
            <p className="text-sm text-gray-400 text-center">Built for Humboldt County businesses</p>
          </div>
          
          <div className="flex flex-col items-center space-y-3 rounded-lg bg-gray-800/50 p-6 backdrop-blur-sm border border-gray-700/50">
            <TrendingUp className="h-8 w-8 text-parascape-green" />
            <h3 className="text-lg font-semibold text-white">Growth Engine</h3>
            <p className="text-sm text-gray-400 text-center">Proven strategies that scale</p>
          </div>
        </motion.div>

        {/* CTA Button */}
        <motion.div
          variants={itemVariants}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <button
            onClick={handleGetStarted}
            className="group relative px-8 py-4 bg-parascape-green hover:bg-parascape-green-light text-black font-bold text-lg rounded-lg transition-all duration-300 transform hover:scale-105 hover:shadow-2xl hover:shadow-parascape-green/25 focus:outline-none focus:ring-4 focus:ring-parascape-green/30"
          >
            <span className="flex items-center space-x-2">
              <Power className="h-5 w-5 group-hover:rotate-12 transition-transform duration-300" />
              <span>Boot Up My Business</span>
            </span>
          </button>
          
          <button
            onClick={() => navigate('/contact/audit')}
            className="px-8 py-4 border-2 border-parascape-green/30 hover:border-parascape-green text-parascape-green hover:text-white font-semibold text-lg rounded-lg transition-all duration-300 hover:bg-parascape-green/10 backdrop-blur-sm"
          >
            Free Digital Audit
          </button>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          variants={itemVariants}
          className="mt-8 text-sm text-gray-500 max-w-2xl mx-auto"
        >
          Ready to experience the Parascape difference? Your business is about to get a whole lot more powerful.
        </motion.p>
      </motion.div>
    </div>
  );
};

export default Hero;
