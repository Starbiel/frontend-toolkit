import { useEffect, useRef } from "react";

const stack: symbol[] = [];
let originalOverflow = "";

/**
 * Registra o overlay aberto em uma pilha global para que, com overlays
 * empilhados (ex: quick-create sobre um Modal), apenas o mais recente
 * responda ao ESC.
 */
export function useOverlayStack(open: boolean) {
  const idRef = useRef(Symbol("overlay"));

  useEffect(() => {
    if (!open) return;
    const id = idRef.current;
    if (stack.length === 0) {
      originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    stack.push(id);
    return () => {
      const index = stack.indexOf(id);
      if (index >= 0) stack.splice(index, 1);
      if (stack.length === 0) document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  return () => stack[stack.length - 1] === idRef.current;
}
