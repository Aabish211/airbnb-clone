import { Footer } from '../components/common/Footer';
import { Navbar } from '../components/common/Navbar';

export const MainLayout = ({ children }) => (
  <div className="flex min-h-screen flex-col bg-white">
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);
