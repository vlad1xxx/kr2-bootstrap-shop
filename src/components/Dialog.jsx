import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/* Модальное окно и боковая панель на классах Bootstrap, но под управлением React:
   фокус переходит внутрь и возвращается обратно, Tab не выходит за пределы окна,
   Escape и клик по фону закрывают, прокрутка страницы блокируется. */

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const ANIMATION_MS = 300;

/** Держит элемент в DOM, пока идёт анимация закрытия. */
function usePresence(open) {
  const [state, setState] = useState(open ? 'open' : 'closed');
  useEffect(() => {
    if (open) {
      setState('opening');
      const frame = requestAnimationFrame(() => requestAnimationFrame(() => setState('open')));
      return () => cancelAnimationFrame(frame);
    }
    setState((s) => (s === 'closed' ? s : 'closing'));
    const timer = setTimeout(() => setState('closed'), ANIMATION_MS);
    return () => clearTimeout(timer);
  }, [open]);
  return state;
}

function useDialogBehaviour(open, onClose, panelRef) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    const panel = panelRef.current;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = scrollbar ? `${scrollbar}px` : '';

    const focusFirst = () => {
      const target = panel?.querySelector('[data-autofocus]') || panel?.querySelector(FOCUSABLE) || panel;
      target?.focus();
    };
    const frame = requestAnimationFrame(focusFirst);

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const nodes = Array.from(panel.querySelectorAll(FOCUSABLE)).filter((n) => n.offsetParent !== null);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [open, panelRef]);
}

export function Drawer({ open, onClose, title, children, footer, placement = 'end' }) {
  const state = usePresence(open);
  const panelRef = useRef(null);
  const titleId = useId();
  useDialogBehaviour(open, onClose, panelRef);
  if (state === 'closed') return null;

  const shown = state === 'open';
  return createPortal(
    <>
      <div
        ref={panelRef}
        className={`offcanvas offcanvas-${placement} zc-drawer${shown ? ' show' : ''}${state === 'closing' ? ' hiding' : ''}`}
        style={{ visibility: 'visible' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="offcanvas-header border-bottom">
          <h2 className="offcanvas-title h5 mb-0" id={titleId}>{title}</h2>
          <button type="button" className="btn-close" aria-label="Закрыть" onClick={onClose} />
        </div>
        <div className="offcanvas-body">{children}</div>
        {footer && <div className="border-top p-3 zc-drawer-footer">{footer}</div>}
      </div>
      <div className={`offcanvas-backdrop fade${shown ? ' show' : ''}`} onClick={onClose} aria-hidden="true" />
    </>,
    document.body,
  );
}

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'lg' }) {
  const state = usePresence(open);
  const panelRef = useRef(null);
  const titleId = useId();
  useDialogBehaviour(open, onClose, panelRef);
  if (state === 'closed') return null;

  const shown = state === 'open';
  return createPortal(
    <>
      <div
        className={`modal fade d-block${shown ? ' show' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
      >
        <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable modal-${size}`}>
          <div className="modal-content border-0 rounded-4" ref={panelRef} tabIndex={-1}>
            <div className="modal-header">
              <div>
                <h2 className="modal-title h5" id={titleId}>{title}</h2>
                {subtitle && <p className="text-body-secondary small mb-0">{subtitle}</p>}
              </div>
              <button type="button" className="btn-close" aria-label="Закрыть" onClick={onClose} />
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </div>
        </div>
      </div>
      <div className={`modal-backdrop fade${shown ? ' show' : ''}`} aria-hidden="true" />
    </>,
    document.body,
  );
}
