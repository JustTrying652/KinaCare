import { Link, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Appointments from "./pages/Appointments";
import BookAppointment from "./pages/BookAppointment";
import Dashboard from "./pages/Dashboard";
import DangerCheck from "./pages/DangerCheck";
import DeliveryFund from "./pages/DeliveryFund";
import Home from "./pages/Home";
import Login from "./pages/Login";
import ProviderWorkspace from "./pages/ProviderWorkspace";
import PublicFund from "./pages/PublicFund";
import Register from "./pages/Register";

function NotFound() {
  return (
    <div className="container mc-section text-center">
      <h1>Page not found</h1>
      <p className="mc-muted">That page does not exist.</p>
      <Link to="/" className="mc-btn mc-btn-primary">
        Back to home
      </Link>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mc-footer">
      <div className="container">
        MamaCare is a demo built with sample data. It does not replace a health worker. If you
        are worried about your health or your baby, go to a health facility.
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/fund/:token" element={<PublicFund />} />

          <Route element={<ProtectedRoute roles={["mother"]} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/appointments" element={<Appointments />} />
            <Route path="/appointments/new" element={<BookAppointment />} />
            <Route path="/danger-check" element={<DangerCheck />} />
            <Route path="/fund" element={<DeliveryFund />} />
          </Route>

          <Route element={<ProtectedRoute roles={["provider", "admin"]} />}>
            <Route path="/provider" element={<ProviderWorkspace />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}