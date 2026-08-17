import {
  FaCloudUploadAlt,
  FaBrain,
  FaLayerGroup,
  FaDownload,
} from "react-icons/fa";

const steps = [
  {
    number: "01",
    icon: <FaCloudUploadAlt />,
    title: "Upload Data",
    description:
      "Upload high-resolution drone images or connect your drone workflow.",
  },
  {
    number: "02",
    icon: <FaBrain />,
    title: "AI Processing",
    description:
      "AI automatically detects, processes and organizes your mapping data.",
  },
  {
    number: "03",
    icon: <FaLayerGroup />,
    title: "Analyze & Review",
    description:
      "Inspect layers, measurements, terrain details and project insights.",
  },
  {
    number: "04",
    icon: <FaDownload />,
    title: "Export & Share",
    description:
      "Download GIS-ready files or securely share results with your team.",
  },
];

function Workflow() {
  return (
    <section
      id="workflow"
      className="relative overflow-hidden border-y border-slate-800 bg-[#030914] py-20"
    >
      {/* Background glows */}
      <div className="absolute left-1/4 top-0 h-72 w-72 rounded-full bg-cyan-500/10 blur-[110px]" />
      <div className="absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-blue-500/10 blur-[110px]" />

      {/* Grid pattern */}
      <div className="absolute inset-0 opacity-[0.04] [background-image:linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:36px_36px]" />

      <div className="relative mx-auto max-w-7xl px-6">
        {/* Heading */}
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-400">
            <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.9)]" />
            How It Works
          </span>

          <h2 className="mt-5 text-3xl font-bold text-white md:text-4xl">
            From Drone Data to
            <span className="text-cyan-400"> Actionable Insights</span>
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-400">
            A simple and intelligent workflow that converts raw aerial imagery
            into accurate maps, analysis and shareable geospatial outputs.
          </p>
        </div>

        {/* Workflow timeline */}
        <div className="relative">
          {/* Desktop connector */}
          <div className="absolute left-[12%] right-[12%] top-[53px] hidden h-[2px] lg:block">
            <div className="h-full w-full bg-gradient-to-r from-cyan-500/20 via-cyan-400 to-cyan-500/20" />
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <div
                key={step.number}
                className="group relative rounded-3xl border border-slate-800/90 bg-slate-900/45 px-6 pb-8 pt-7 text-center backdrop-blur-sm transition duration-300 hover:-translate-y-2 hover:border-cyan-500/70 hover:bg-slate-900/70 hover:shadow-[0_20px_60px_rgba(6,182,212,0.12)]"
              >
                {/* Step badge */}
                <div className="absolute right-5 top-5 rounded-full border border-slate-700 bg-slate-950/80 px-3 py-1 text-xs font-bold text-slate-500 transition group-hover:border-cyan-500/40 group-hover:text-cyan-400">
                  STEP {step.number}
                </div>

                {/* Icon circle */}
                <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-cyan-500/40 bg-[#071321] text-4xl text-cyan-400 shadow-[0_0_35px_rgba(6,182,212,0.12)] transition duration-300 group-hover:scale-105 group-hover:border-cyan-400 group-hover:bg-cyan-500 group-hover:text-slate-950 group-hover:shadow-[0_0_45px_rgba(6,182,212,0.35)]">
                  <div className="absolute inset-2 rounded-full border border-cyan-400/10" />
                  <span className="relative z-10">{step.icon}</span>
                </div>

                {/* Number under icon */}
                <p className="text-sm font-bold uppercase tracking-[0.25em] text-cyan-400">
                  {step.number}
                </p>

                <h3 className="mt-3 text-xl font-bold text-white">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  {step.description}
                </p>

                {/* Bottom highlight */}
                <div className="mx-auto mt-6 h-[2px] w-12 rounded-full bg-cyan-500/50 transition-all duration-300 group-hover:w-24 group-hover:bg-cyan-400" />

                {/* Arrow on desktop */}
                {index < steps.length - 1 && (
                  <span className="absolute -right-4 top-[46px] z-20 hidden h-3 w-3 rotate-45 border-r-2 border-t-2 border-cyan-400 lg:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default Workflow;