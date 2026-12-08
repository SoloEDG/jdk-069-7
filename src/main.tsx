import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CircuitStudio } from './features/circuit/ui/CircuitStudio';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CircuitStudio />
  </StrictMode>,
);
