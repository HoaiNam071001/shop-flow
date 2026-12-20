import { useEffect, useState } from 'react';

export type ProductLeave = {
  destination?: string;
  setDestination: (value?: string) => void;
  leave: (target: string) => void;
  request: (target: string) => void;
};

function linkTarget(event: MouseEvent): string | undefined {
  const modified = [event.metaKey, event.ctrlKey, event.altKey, event.shiftKey].some(Boolean);
  if (
    modified ||
    event.defaultPrevented ||
    event.button !== 0 ||
    !(event.target instanceof Element)
  ) {
    return undefined;
  }
  const anchor = event.target.closest('a');
  if (!anchor || !['', '_self'].includes(anchor.target)) {
    return undefined;
  }
  const href = anchor.getAttribute('href');
  return href?.startsWith('#') ? href : undefined;
}

function listenForExit(route: string, request: (target: string) => void): () => void {
  const unload = (event: BeforeUnloadEvent): void => {
    event.preventDefault();
  };
  const hash = (): void => {
    const target = window.location.hash;
    if (target !== route) {
      window.history.replaceState(null, '', route);
      request(target);
    }
  };
  const click = (event: MouseEvent): void => {
    const href = linkTarget(event);
    if (href && href !== route) {
      event.preventDefault();
      request(href);
    }
  };
  window.addEventListener('beforeunload', unload);
  window.addEventListener('hashchange', hash, true);
  document.addEventListener('click', click, true);
  return () => {
    window.removeEventListener('beforeunload', unload);
    window.removeEventListener('hashchange', hash, true);
    document.removeEventListener('click', click, true);
  };
}

export function useProductLeave(route: string, dirty: boolean, saving: boolean): ProductLeave {
  const [destination, setDestination] = useState<string>();
  const [exit, setExit] = useState<{ route: string }>();
  useEffect(() => {
    if (exit) {
      window.location.hash = exit.route;
      return undefined;
    }
    if (dirty || saving) {
      return listenForExit(route, (target) => {
        if (!saving) {
          setDestination(target);
        }
      });
    }
    return undefined;
  }, [route, dirty, saving, exit]);

  function leave(target: string): void {
    setExit({ route: target });
  }
  function request(target: string): void {
    if (saving) {
      return;
    }
    if (dirty) {
      setDestination(target);
    } else {
      leave(target);
    }
  }
  return { destination, setDestination, leave, request };
}
