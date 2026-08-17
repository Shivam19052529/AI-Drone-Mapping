import { Link } from "react-router-dom";
import {
  FaArrowRight,
  FaCrosshairs,
  FaLayerGroup,
  FaHeadset,
} from "react-icons/fa";
import drone from "../../assets/images/drone-hero.png";

function Hero() {
  return (
    <section className="relative w-full overflow-hidden bg-[#020b14] pt-10 sm:pt-12 lg:pt-[50px]">
      {/* Background Effects */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[35%] top-[20%] h-[420px] w-[520px] rounded-full bg-cyan-500/[0.08] blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(34,211,238,0.35) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />
      </div>

      {/* AI Drone Mapping Hero Container */}
      <div className="mx-auto w-full max-w-[1500px] px-4 sm:px-5 lg:px-6 xl:px-8">
        <div className="relative grid items-center gap-10 pb-10 pt-7 sm:gap-12 sm:pb-14 sm:pt-9 lg:min-h-[500px] lg:grid-cols-[1.02fr_0.98fr] lg:gap-8 lg:py-12">
          {/* LEFT CONTENT */}
          <div className="relative z-20">
            {/* Badge */}
            <div className="inline-flex items-center gap-2.5 rounded-full border border-cyan-500/30 bg-cyan-500/[0.06] px-3.5 py-2 shadow-sm backdrop-blur sm:gap-3 sm:px-4">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]" />

              <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-cyan-300 sm:text-xs sm:tracking-[0.12em]">
                AI Powered Drone Mapping Platform
              </span>
            </div>

            {/* Heading */}
            <h1 className="mt-5 max-w-[720px] text-[38px] font-extrabold leading-[1.04] tracking-[-0.04em] text-white min-[420px]:text-[42px] sm:mt-7 sm:text-[52px] md:text-[58px] lg:text-[50px] xl:text-[58px]">
              <span className="block">Transform Drone</span>
              <span className="block">Images Into</span>
              <span className="block text-cyan-400">
                Intelligent Maps
              </span>
            </h1>

            {/* Description */}
            <p className="mt-5 max-w-[600px] text-[14px] leading-7 text-slate-400 sm:text-[16px] sm:leading-8 md:text-[17px] lg:max-w-[560px] lg:text-lg">
              AI-powered mapping platform for Agriculture, Mining,
              Construction, Smart Cities and GIS Digitization.
            </p>

            {/* Buttons */}
            <div className="mt-7 flex flex-col gap-3 min-[430px]:flex-row sm:mt-9 sm:items-center sm:gap-4">
              <Link
                to="/mapper"
                className="group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 text-sm font-bold text-slate-950 shadow-[0_15px_40px_rgba(34,211,238,0.18)] transition duration-300 hover:-translate-y-1 hover:bg-cyan-300 min-[430px]:w-auto"
              >
                Get Started

                <FaArrowRight className="text-sm transition-transform duration-300 group-hover:translate-x-1" />
              </Link>

              <a
                href="#features"
                className="group inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-slate-950/20 px-6 text-sm font-bold text-white transition duration-300 hover:-translate-y-1 hover:border-cyan-400 hover:text-cyan-300 min-[430px]:w-auto"
              >
                Explore More

                <FaArrowRight className="text-sm transition-transform duration-300 group-hover:translate-x-1" />
              </a>
            </div>

            {/* Stats */}
            <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-4 sm:mt-8 sm:grid-cols-3 sm:gap-4 lg:max-w-[690px]">
              {/* Accuracy */}
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/[0.08] text-cyan-400 ring-1 ring-cyan-500/20 sm:h-11 sm:w-11 lg:h-12 lg:w-12">
                  <FaCrosshairs />
                </span>

                <div>
                  <p className="text-lg font-extrabold text-white sm:text-xl">
                    99.9%
                  </p>
                  <p className="text-[12px] text-slate-400 sm:text-[13px]">
                    Accuracy
                  </p>
                </div>
              </div>

              {/* Projects */}
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/[0.08] text-cyan-400 ring-1 ring-cyan-500/20 sm:h-11 sm:w-11 lg:h-12 lg:w-12">
                  <FaLayerGroup />
                </span>

                <div>
                  <p className="text-lg font-extrabold text-white sm:text-xl">
                    500+
                  </p>
                  <p className="text-[12px] text-slate-400 sm:text-[13px]">
                    Projects
                  </p>
                </div>
              </div>

              {/* Support */}
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/[0.08] text-cyan-400 ring-1 ring-cyan-500/20 sm:h-11 sm:w-11 lg:h-12 lg:w-12">
                  <FaHeadset />
                </span>

                <div>
                  <p className="text-lg font-extrabold text-white sm:text-xl">
                    24/7
                  </p>
                  <p className="text-[12px] text-slate-400 sm:text-[13px]">
                    Support
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT VISUAL */}
          <div className="relative z-10 mx-auto w-full max-w-[780px]">
            <div className="relative mx-auto aspect-[780/600] w-full max-w-[780px]">
              {/* Glow */}
              <div className="absolute bottom-[4%] left-1/2 h-[82%] w-[78%] -translate-x-1/2 rounded-full bg-cyan-500/[0.07] blur-[90px]" />

              {/* Drone Image */}
              <img
                src={drone}
                alt="AI Drone Mapping Platform"
                
              />

              {/* AI Badge */}
              <div className="absolute right-[2%] top-[14%] z-20 flex h-[92px] w-[92px] flex-col items-center justify-center rounded-full border border-cyan-500/30 bg-[#04101c]/85 shadow-[0_15px_40px_rgba(15,23,42,0.25)] backdrop-blur-xl sm:right-[4%] sm:h-[100px] sm:w-[100px] lg:right-[-2%]">
                <span className="text-2xl font-black text-white">
                  AI
                </span>

                <span className="mt-1 text-xs font-medium text-cyan-400">
                  Powered
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;