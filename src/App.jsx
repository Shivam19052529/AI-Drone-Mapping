import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Mapper from "./pages/Mapper";

function App() {
  return (
    <BrowserRouter>

      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/mapper" element={<Mapper />} />

      </Routes>

    </BrowserRouter>
  );
}

export default App;