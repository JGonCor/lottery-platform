import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Endurecemos seguridad: bloquear eval en producción
if (process.env.NODE_ENV === 'production') {
  try {
    // Reemplaza eval por una función que lanza error si alguien lo invoca
    // Esto complementa la política CSP para evitar ejecución dinámica
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).eval = function blockedEval() {
      throw new Error('Uso de eval bloqueado en producción');
    };
  } catch {
    // Ignorar si el entorno no permite redefinir
  }
}

const rootElement = document.getElementById('root');

if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<App />);
} else {
  console.error('Root element not found!');
}
