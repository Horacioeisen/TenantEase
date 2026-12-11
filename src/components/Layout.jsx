import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuth } from "../context/AuthContext";

export default function Layout({ title, subtitle, children }) {
  const { user } = useAuth();
  return (
    <div className="app-layout">
      <Sidebar role={user.role} />
      <main className="main-content">
        <Topbar title={title} subtitle={subtitle} />
        <section className="content">{children}</section>
      </main>
    </div>
  );
}
