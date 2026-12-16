import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ExamDeltaApp } from './App';
import './delta.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Exam Delta root element is missing.');
}

createRoot(root).render(
  <StrictMode>
    <ExamDeltaApp />
  </StrictMode>,
);
