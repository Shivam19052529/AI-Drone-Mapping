import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaGithub,
} from "react-icons/fa";

function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-[#030712]">
      <div className="mx-auto max-w-7xl px-6 py-16">

        <div className="grid gap-12 lg:grid-cols-6">

          {/* Logo */}
          <div className="lg:col-span-2">

            <h2 className="text-4xl font-bold text-white">
              AI<span className="text-cyan-400">Drone</span>
            </h2>

            <p className="mt-5 max-w-sm text-slate-400 leading-8">
              AI-powered drone mapping platform for Agriculture,
              Mining, Construction, GIS Digitization and Smart Cities.
            </p>

            <div className="mt-8 flex gap-4">

              <a
                href="#"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 text-slate-400 transition hover:border-cyan-400 hover:text-cyan-400"
              >
                <FaFacebookF />
              </a>

              <a
                href="#"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 text-slate-400 transition hover:border-cyan-400 hover:text-cyan-400"
              >
                <FaInstagram />
              </a>

              <a
                href="#"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 text-slate-400 transition hover:border-cyan-400 hover:text-cyan-400"
              >
                <FaLinkedinIn />
              </a>

              <a
                href="#"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 text-slate-400 transition hover:border-cyan-400 hover:text-cyan-400"
              >
                <FaGithub />
              </a>

            </div>

          </div>

          {/* Platform */}

          <div>

            <h3 className="mb-6 text-lg font-semibold text-white">
              Platform
            </h3>

            <ul className="space-y-4 text-slate-400">

              <li><a href="#" className="hover:text-cyan-400">Features</a></li>
              <li><a href="#" className="hover:text-cyan-400">How it Works</a></li>
              <li><a href="#" className="hover:text-cyan-400">Pricing</a></li>
              <li><a href="#" className="hover:text-cyan-400">Integrations</a></li>

            </ul>

          </div>

          {/* Services */}

          <div>

            <h3 className="mb-6 text-lg font-semibold text-white">
              Services
            </h3>

            <ul className="space-y-4 text-slate-400">

              <li><a href="#" className="hover:text-cyan-400">Agriculture</a></li>
              <li><a href="#" className="hover:text-cyan-400">Mining</a></li>
              <li><a href="#" className="hover:text-cyan-400">Construction</a></li>
              <li><a href="#" className="hover:text-cyan-400">GIS Mapping</a></li>

            </ul>

          </div>

          {/* Company */}

          <div>

            <h3 className="mb-6 text-lg font-semibold text-white">
              Company
            </h3>

            <ul className="space-y-4 text-slate-400">

              <li><a href="#" className="hover:text-cyan-400">About</a></li>
              <li><a href="#" className="hover:text-cyan-400">Blog</a></li>
              <li><a href="#" className="hover:text-cyan-400">Careers</a></li>
              <li><a href="#" className="hover:text-cyan-400">Contact</a></li>

            </ul>

          </div>

          {/* Newsletter */}

          <div>

            <h3 className="mb-6 text-lg font-semibold text-white">
              Newsletter
            </h3>

            <p className="mb-5 text-slate-400">
              Get the latest updates and product news.
            </p>

            <input
              type="email"
              placeholder="Enter your email"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan-400"
            />

            <button className="mt-4 w-full rounded-xl bg-cyan-500 py-3 font-semibold text-slate-900 transition hover:bg-cyan-400">
              Subscribe
            </button>

          </div>

        </div>

        {/* Bottom */}

        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-sm text-slate-500 md:flex-row">

          <p>
            © 2026 AI Drone Mapping. All Rights Reserved.
          </p>

          <div className="flex gap-6">

            <a href="#" className="hover:text-cyan-400">
              Privacy Policy
            </a>

            <a href="#" className="hover:text-cyan-400">
              Terms
            </a>

            <a href="#" className="hover:text-cyan-400">
              Cookies
            </a>

          </div>

        </div>

      </div>
    </footer>
  );
}

export default Footer;