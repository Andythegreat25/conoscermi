import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import App from './App.tsx';
import './index.css';

// "user": chi ha attivo "Riduci movimento" non vede più spostamenti e scale nelle animazioni
// di motion (restano le dissolvenze). Il CSS e il cerchio di Respira lo gestivano già da soli.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <App />
      </HashRouter>
    </MotionConfig>
  </StrictMode>,
);
