import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/index.css';
import './styles/aboutSection.css';
import './styles/aboutSphereTest.css';
import './styles/comicProjects.css';
import './styles/vintageLetter.css';
import './styles/trophyShelf.css';

import './styles/theme.css';
import './styles/night.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
