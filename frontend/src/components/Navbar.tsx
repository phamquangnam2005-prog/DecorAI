import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, LayoutDashboard, LogIn, LogOut, Search, Sparkles } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const navItems = [
  { to: "/", label: "Khám phá SP", icon: Search },
  { to: "/advisor", label: "Trợ lý AI Tư vấn", icon: Sparkles },
  { to: "/admin", label: "Quản trị & Kho", icon: LayoutDashboard },
];

export function Navbar({ mode }: { mode?: string }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    if (pathname.startsWith("/admin")) navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E0D6] bg-[#FAF8F5]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5C6F5B] text-white shadow-sm">
            <Home className="h-5 w-5" />
          </div>
          <div className="hidden sm:block">
            <div className="text-base font-bold tracking-tight text-[#262320]">
              Decor<span className="text-[#5C6F5B]">AI</span>
            </div>
            <div className="text-[11px] leading-none text-[#7A7168]">
              Quản lý &amp; Tư vấn không gian sống
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active =
              to === "/" ? pathname === "/" : pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition sm:px-3.5 ${
                  active
                    ? "bg-[#262320] text-[#FAF8F5]"
                    : "text-[#574F47] hover:bg-[#EFEAE2]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden md:inline">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span
            className={`hidden rounded-full px-2.5 py-1 text-xs font-medium lg:inline-flex ${
              mode === "database"
                ? "bg-[#E6EFE6] text-[#355034]"
                : "bg-[#F5E9DC] text-[#8A4F2B]"
            }`}
          >
            {mode === "database" ? "DB Đã kết nối" : "Chế độ Demo"}
          </span>

          {user ? (
            <div className="flex items-center gap-2">
              {user.avatar_url && (
                <img
                  src={user.avatar_url}
                  alt={user.full_name}
                  className="h-8 w-8 rounded-full border border-[#DDD6CA] object-cover"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="hidden text-right sm:block">
                <div className="max-w-[140px] truncate text-xs font-semibold text-[#262320]">
                  {user.full_name}
                </div>
                <div className="text-[10px] uppercase tracking-wide text-[#7A7168]">
                  {user.role}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DDD6CA] bg-white text-[#574F47] transition hover:border-[#B86B4B] hover:text-[#B86B4B]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD6CA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#262320] transition hover:border-[#5C6F5B] hover:text-[#5C6F5B]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Đăng nhập</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
