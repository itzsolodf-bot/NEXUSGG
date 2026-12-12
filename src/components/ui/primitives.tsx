"use client";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Card({ children, className, title, action, icon }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <section className={cx("card", className)}>
      {(title || action) && (
        <header className="mb-3 flex items-center justify-between gap-2">
          <h2 className="hud-title flex items-center gap-2 text-[15px] text-white">{icon}{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

type BtnVariant = "lime" | "pill" | "ghost" | "danger" | "outline";
export function Button({ variant = "lime", className, size = "md", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg" }) {
  const v: Record<BtnVariant, string> = {
    lime: "bg-lime text-canvas font-bold hover:brightness-110",
    pill: "bg-pill text-white hover:bg-[#2b2f38]",
    ghost: "bg-transparent text-mute hover:text-white",
    danger: "bg-coral/15 text-coral hover:bg-coral/25",
    outline: "border border-line text-white hover:border-lime/60",
  };
  const s = { sm: "h-8 px-3 text-xs", md: "h-10 px-4 text-sm", lg: "h-14 px-5 text-base" }[size];
  return <button {...rest} className={cx("inline-flex items-center justify-center gap-2 rounded-xl transition active:scale-[.98] disabled:opacity-40 disabled:pointer-events-none", v[variant], s, className)} />;
}

export function Pills<T extends string>({ value, onChange, options, className, size = "md" }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string; size?: "sm" | "md" }) {
  return (
    <div className={cx("no-scrollbar flex gap-1.5 overflow-x-auto", className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "shrink-0 rounded-full font-semibold transition",
            size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-2 text-sm",
            value === o.value ? "bg-lime text-canvas" : "bg-pill text-mute hover:text-white",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="grid rounded-xl bg-pill p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className={cx("rounded-lg py-2 text-sm font-semibold transition", value === o.value ? "bg-lime text-canvas" : "text-mute hover:text-white")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, accent = "#B8F83B", sub }: { label: string; value: ReactNode; accent?: string; sub?: ReactNode }) {
  return (
    <div className="rounded-xl bg-pill/70 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-mute">{label}</div>
      <div className="hud-title mt-0.5 text-2xl" style={{ color: accent }}>{value}</div>
      {sub && <div className="text-[11px] text-mute">{sub}</div>}
    </div>
  );
}

export function Bar({ pct, color = "#B8F83B", className }: { pct: number; color?: string; className?: string }) {
  return (
    <div className={cx("h-2 w-full overflow-hidden rounded-full bg-pill", className)}>
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, pct))}%` }} transition={{ duration: 0.6 }} />
    </div>
  );
}

/** Renders children into document.body so overlays escape page stacking contexts. */
export function Portal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}

export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <Portal>
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm lg:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            className={cx("safe-bottom max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-line bg-surface p-5 lg:rounded-3xl", wide ? "lg:max-w-2xl" : "lg:max-w-md")}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="hud-title text-lg text-white">{title}</h3>
              <button onClick={onClose} aria-label="Close" className="rounded-full bg-pill p-2 text-mute hover:text-white"><X size={16} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    </Portal>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-mute">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-mute">{hint}</span>}
    </label>
  );
}

const inputCls = "w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-white placeholder:text-mute/60 outline-none focus:border-lime/70";
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(inputCls, p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cx(inputCls, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(inputCls, "min-h-20", p.className)} />;

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-center gap-3">
      <span className={cx("relative h-6 w-11 rounded-full transition", checked ? "bg-lime" : "bg-pill")}>
        <span className={cx("absolute top-0.5 h-5 w-5 rounded-full transition", checked ? "left-[22px] bg-canvas" : "left-0.5 bg-mute")} />
      </span>
      {label && <span className="text-sm text-white">{label}</span>}
    </button>
  );
}

export function Avatar({ src, name, size = 44, ring = "#B8F83B", fluid }: { src?: string | null; name: string; size?: number; ring?: string; fluid?: boolean }) {
  const [broken, setBroken] = useState(false);
  const initials = name.split(/[\s_]+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
  return (
    <div className={cx("shrink-0 overflow-hidden bg-gradient-to-br from-storm/50 to-cyan/40", fluid ? "aspect-square w-full" : "rounded-xl")} style={fluid ? undefined : { width: size, height: size, boxShadow: `0 0 0 2px ${ring}` }}>
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} width={size} height={size} className="h-full w-full object-cover" onError={() => setBroken(true)} loading="lazy" />
      ) : (
        <div className="hud-title flex h-full w-full items-center justify-center text-white" style={{ fontSize: size * 0.36 }}>{initials}</div>
      )}
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line px-4 py-8 text-center">
      <div className="text-lime">{icon}</div>
      <div className="hud-title text-white">{title}</div>
      <p className="max-w-xs text-sm text-mute">{body}</p>
      {action}
    </div>
  );
}

export function Badge({ children, color = "#B8F83B" }: { children: ReactNode; color?: string }) {
  return <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ background: `${color}22`, color }}>{children}</span>;
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const show = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 2600);
  };
  const node = (
    <Portal>
    <AnimatePresence>
      {msg && (
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-lime px-4 py-2 text-sm font-bold text-canvas shadow-lg lg:bottom-8">
          {msg}
        </motion.div>
      )}
    </AnimatePresence>
    </Portal>
  );
  return { show, node };
}
