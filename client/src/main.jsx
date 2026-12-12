import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { LanguageProvider } from './i18n/LanguageProvider.js';
import { installPageNavigation } from './utils/pageNavigation.js';
import { installScrollReveal } from './utils/scrollReveal.js';
import './index.css';

installPageNavigation();
installScrollReveal();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LanguageProvider><App /></LanguageProvider>
  </React.StrictMode>
);
