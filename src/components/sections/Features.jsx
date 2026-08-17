import {
  FaBrain,
  FaLayerGroup,
  FaCrosshairs,
  FaBolt,
  FaPlug,
  FaShieldAlt,
} from "react-icons/fa";

const features = [
  {
    icon: <FaBrain />,
    title: "AI-Powered Processing",
    description:
      "Advanced AI models for high-accuracy mapping and analysis.",
  },
  {
    icon: <FaLayerGroup />,
    title: "Multi-Layer Mapping",
    description:
      "Generate DSM, DTM, orthomosaic and 3D models easily.",
  },
  {
    icon: <FaCrosshairs />,
    title: "High Accuracy",
    description:
      "Sub-centimeter accuracy for reliable and precise results.",
  },
  {
    icon: <FaBolt />,
    title: "Fast & Scalable",
    description:
      "Cloud-based processing for large datasets in minutes.",
  },
  {
    icon: <FaPlug />,
    title: "Easy Integration",
    description:
      "Seamless API integration with GIS and third-party tools.",
  },
  {
    icon: <FaShieldAlt />,
    title: "Secure Data",
    description:
      "Enterprise-grade security to protect your critical data.",
  },
];

function Features() {
  return (
    <section
      id="features"
      className="relative overflow-hidden border-b border-slate-800 bg-[#030b17] py-16"
    >
      {/* Background glow */}
      <div className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/5 blur-[100px]" />

      <div className="relative mx-auto max-w-7xl px-6">
        {/* Heading */}
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-400">
            Features
          </p>

          <h2 className="mt-3 text-3xl font-bold text-white md:text-4xl">
            Powerful Features for Accurate Mapping
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-400 md:text-base">
            Process drone data faster, generate detailed maps and analyze every
            project with intelligent geospatial tools.
          </p>
        </div>

        {/* Feature cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="group relative overflow-hidden rounded-xl border border-slate-800 bg-[#07111e]/80 px-5 py-6 text-center transition duration-300 hover:-translate-y-1 hover:border-cyan-500/70 hover:bg-[#091725] hover:shadow-[0_15px_40px_rgba(6,182,212,0.1)]"
            >
              {/* Hover top line */}
              <div className="absolute left-1/2 top-0 h-[2px] w-0 -translate-x-1/2 bg-cyan-400 transition-all duration-300 group-hover:w-full" />

              {/* Icon */}
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-cyan-500/30 bg-cyan-500/10 text-2xl text-cyan-400 shadow-[0_0_25px_rgba(6,182,212,0.08)] transition duration-300 group-hover:scale-110 group-hover:border-cyan-400 group-hover:bg-cyan-500 group-hover:text-slate-950 group-hover:shadow-[0_0_30px_rgba(6,182,212,0.3)]">
                {feature.icon}
              </div>

              <h3 className="mt-5 text-base font-semibold text-white">
                {feature.title}
              </h3>

              <p className="mt-3 text-xs leading-5 text-slate-400">
                {feature.description}
              </p>

              {/* Bottom decoration */}
              <div className="mx-auto mt-5 h-px w-8 bg-cyan-500/30 transition-all duration-300 group-hover:w-16 group-hover:bg-cyan-400" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Features;