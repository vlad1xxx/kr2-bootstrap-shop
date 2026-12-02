import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

/* Находим все места для React на странице. Внутри них лежит запасная разметка
   для браузеров без JavaScript — убираем её перед отрисовкой компонентов. */
const nodes = Array.from(document.querySelectorAll('[data-island]'));
nodes.forEach((el) => el.replaceChildren());

const host = document.createElement('div');
host.id = 'react-root';
document.body.appendChild(host);

createRoot(host).render(
  <StrictMode>
    <App nodes={nodes} />
  </StrictMode>,
);
