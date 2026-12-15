"use client";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import Icon from "@/components/Icon";

export default function Modal({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = o;
    };
  }, [onClose]);
  // Render on <body> so a parent with a transform or blur (like the sticky side panel) can't trap or clip it.
  // Modals only open after a tap, so document always exists here.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`box ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="hd">
          <h3>{title}</h3>
          <button className="x" onClick={onClose} aria-label="Close"><Icon name="close" size={20} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
