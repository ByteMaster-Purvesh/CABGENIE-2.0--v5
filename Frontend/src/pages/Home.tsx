import React from 'react';
import { useAppMode } from '../contexts/AppModeContext';
import TraditionalHome from '../components/home/TraditionalHome';
import AIHome from '../components/home/AIHome';

const Home: React.FC = () => {
  const { mode } = useAppMode();

  return (
    <>
      {mode === 'traditional' ? <TraditionalHome /> : <AIHome />}
    </>
  );
};

export default Home;
