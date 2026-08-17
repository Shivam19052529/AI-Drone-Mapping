function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">

        <div className="text-2xl font-bold text-white">
          AI<span className="text-cyan-400">Drone</span>
        </div>

        <nav className="hidden gap-8 text-sm font-medium text-slate-300 md:flex">
          <a href="#" className="transition hover:text-cyan-400">Home</a>
          <a href="#features" className="transition hover:text-cyan-400">Features</a>
          <a href="#" className="transition hover:text-cyan-400">Services</a>
          <a href="#" className="transition hover:text-cyan-400">Pricing</a>
          <a href="#" className="transition hover:text-cyan-400">Contact</a>
        </nav>

        <button className="rounded-lg bg-cyan-500 px-5 py-2 font-semibold text-slate-900 transition hover:bg-cyan-400">
          Book Demo
        </button>

      </div>
    </header>
  );
}

export default Navbar;