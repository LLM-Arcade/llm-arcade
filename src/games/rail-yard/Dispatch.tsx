import type { ReactNode } from "react";
import { districts, sky } from "./districts";

// Choice screens sit inside the cabinet (including fullscreen). The simulation
// has already stopped at the station; the next choice starts it again.
export default function Dispatch({ district, title, detail, children, fork }: {
  district: number;
  fork?: boolean;
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return <section aria-label={title} className="absolute inset-0 overflow-y-auto bg-[#231812]/75">
    <div className="flex min-h-full items-center justify-center px-3 pb-4 pt-12 sm:px-6">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-[#f9e9c8] text-[#362419] shadow-xl">
        <div className="flex items-stretch bg-[#362419] text-[#fff2ca]">
          <div className="min-w-0 flex-1 py-3 pl-4 sm:py-5 sm:pl-6">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#ffbe5b] sm:text-xs">
              {fork ? "Departing" : "Next"} · {districts[district].name}
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold leading-none tracking-tight sm:text-3xl">{title}</h2>
          </div>
          <img className="w-[31%] object-cover sm:w-[38%]" src={sky(district)} alt="" />
        </div>
        <p className="border-b border-dashed border-[#634934]/40 px-4 py-2 text-xs font-semibold sm:px-6 sm:py-3 sm:text-sm">{detail}</p>
        <div className="grid grid-cols-2 gap-2 p-3 sm:gap-3 sm:p-5">{children}</div>
      </div>
    </div>
  </section>;
}

export function Choice({ number, label, description, accent, disabled, onChoose, destination }: {
  number: number;
  label: string;
  description: string;
  accent?: boolean;
  disabled?: boolean;
  destination?: number;
  onChoose: () => void;
}) {
  return <button onClick={onChoose} disabled={disabled}
    className={`flex flex-col items-start gap-1 rounded-xl p-2.5 text-left ring-1 ring-[#432918]/15 transition-colors enabled:hover:bg-[#ffc960] focus-visible:outline-2 focus-visible:outline-terra disabled:opacity-50 sm:p-4 ${accent ? "bg-[#f8d590]" : "bg-[#fffaed]"}`}>
    {destination !== undefined && <>
      <img alt="" src={sky(destination)} className="h-10 w-full rounded-md object-cover sm:h-16" />
      <span className="text-xs font-semibold">{districts[destination].name}</span>
    </>}
    <span className="flex items-center gap-1.5 font-display text-sm font-extrabold leading-tight sm:text-lg">
      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#3e2818] font-mono text-[11px] text-[#fff2cb] sm:size-6">{number}</span>
      {label}
    </span>
    <span className="text-[11px] font-medium leading-snug sm:text-sm">{description}</span>
  </button>;
}
