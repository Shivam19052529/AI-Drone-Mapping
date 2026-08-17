import {
  FaSeedling,
  FaMountain,
  FaBuilding,
  FaMapMarkedAlt,
  FaCity,
} from "react-icons/fa";

const services = [
  {
    icon: <FaSeedling />,
    title: "Agriculture Mapping",
    description:
      "Crop health monitoring, field analysis, irrigation planning and yield insights.",
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80",
  },
  {
    icon: <FaMountain />,
    title: "Mining Mapping",
    description:
      "Volume estimation, stockpile analysis, terrain modeling and site monitoring.",
    image:
      "https://images.unsplash.com/photo-1582281298055-e25b84a30b0b?auto=format&fit=crop&w=900&q=80",
  },
  {
    icon: <FaBuilding />,
    title: "Construction Mapping",
    description:
      "Track project progress, inspect sites and create accurate 3D surface models.",
    image:
      "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
  },
  {
    icon: <FaMapMarkedAlt />,
    title: "GIS Digitization",
    description:
      "Convert imagery, maps and survey data into accurate GIS-ready digital layers.",
    image:
      "https://images.unsplash.com/photo-1569336415962-a4bd9f69c07b?auto=format&fit=crop&w=900&q=80",
  },
  {
    icon: <FaCity />,
    title: "Smart City Solutions",
    description:
      "Urban planning, infrastructure inspection and intelligent asset monitoring.",
    image:
      "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=900&q=80",
  },
];

function Services() {
  return (
    <section
      id="services"
      className="relative overflow-hidden border-b border-slate-800 bg-[#020813] py-16"
    >
      {/* Background glow */}
      <div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/5 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-6">
        {/* Heading */}
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-400">
            Services
          </p>

          <h2 className="mt-3 text-3xl font-bold text-white md:text-4xl">
            Our Mapping Services
          </h2>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-400 md:text-base">
            Industry-focused drone mapping solutions designed for accurate
            analysis, monitoring and smarter decision-making.
          </p>
        </div>

        {/* Service cards */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {services.map((service) => (
            <article
              key={service.title}
              className="group overflow-hidden rounded-2xl border border-slate-800 bg-[#07111e] transition duration-300 hover:-translate-y-2 hover:border-cyan-500/70 hover:shadow-[0_20px_50px_rgba(6,182,212,0.12)]"
            >
              {/* Image */}
              <div className="relative h-40 overflow-hidden">
                <img
                  src={service.image}
                  alt={service.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#07111e] via-[#07111e]/20 to-transparent" />

                {/* Icon */}
                <div className="absolute bottom-4 left-4 flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-500/30 bg-slate-950/80 text-xl text-cyan-400 backdrop-blur">
                  {service.icon}
                </div>
              </div>

              {/* Content */}
              <div className="p-5">
                <h3 className="text-lg font-bold text-white">
                  {service.title}
                </h3>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  {service.description}
                </p>

                <a
                  href="#contact"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 transition hover:gap-3 hover:text-cyan-300"
                >
                  Learn More
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Services;