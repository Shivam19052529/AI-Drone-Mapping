import Navbar from "../components/layout/Navbar";
import Hero from "../components/sections/Hero";
import Features from "../components/sections/Features";
import Workflow from "../components/sections/Workflow";
import Services from "../components/sections/Services";
import FAQ from "../components/sections/FAQ";
import Footer from "../components/layout/Footer";

function Home() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <Features />
        <Workflow />
        <Services />
        <FAQ />
      </main>

      <Footer />
    </>
  );
}

export default Home;
