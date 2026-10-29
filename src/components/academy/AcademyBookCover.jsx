import { FiBookOpen } from "react-icons/fi";

const COVER_STYLES = [
  "from-indigo-950 via-blue-900 to-cyan-700",
  "from-slate-950 via-emerald-950 to-teal-700",
  "from-rose-950 via-fuchsia-950 to-violet-700",
  "from-amber-950 via-orange-900 to-rose-700",
  "from-slate-950 via-slate-800 to-blue-700",
];

function coverStyle(title = "") {
  return COVER_STYLES[
    [...title].reduce((total, character) => total + character.charCodeAt(0), 0) %
      COVER_STYLES.length
  ];
}

export default function AcademyBookCover({
  title,
  subtitle = "Algorise Tech Explorers Academy",
  compact = false,
}) {
  return (
    <div
      className={`relative isolate flex overflow-hidden rounded-r-lg bg-gradient-to-br ${coverStyle(title)} text-white shadow-xl ${compact ? "min-h-44" : "min-h-64"}`}
      aria-hidden="true"
    >
      <div className="absolute inset-y-0 left-0 w-3 bg-black/20 shadow-[2px_0_8px_rgba(0,0,0,0.25)]" />
      <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full border-[24px] border-white/10" />
      <div className="absolute -bottom-16 -right-8 h-52 w-52 rounded-full border border-white/15" />
      <div className="relative flex w-full flex-col justify-between p-5 pl-7">
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">
          <span>ATE · EBOOK</span>
          <FiBookOpen className="h-4 w-4" />
        </div>
        <div>
          <p className={`font-extrabold leading-tight tracking-tight ${compact ? "line-clamp-3 text-xl" : "line-clamp-3 text-2xl"}`}>
            {title || "Course book"}
          </p>
          <span className="mt-3 block h-1 w-10 rounded-full bg-cyan-300" />
          <p className="mt-3 line-clamp-2 text-xs font-medium text-white/75">
            {subtitle}
          </p>
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">
          Read · Learn · Build
        </p>
      </div>
    </div>
  );
}
