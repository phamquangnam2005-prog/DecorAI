import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { SocialAuthButtons } from "../components/SocialAuthButtons";
import type { AuthUser } from "../types";

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [tab, setTab] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const redirectAfterAuth = (user: AuthUser) => {
    if (from && (from !== "/admin" || user.role !== "customer")) {
      navigate(from, { replace: true });
    } else if (user.role === "admin" || user.role === "staff") {
      navigate("/admin", { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const user =
        tab === "login"
          ? await login(email.trim(), password)
          : await register(fullName.trim(), email.trim(), password);
      redirectAfterAuth(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Thao tác thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-10 sm:py-14">
      <div className="rounded-3xl border border-[#E6E0D6] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#5C6F5B] text-white shadow-sm">
            <Home className="h-5 w-5" />
          </div>
          <h1 className="mt-3 text-xl font-bold text-[#262320]">
            {tab === "login" ? "Đăng nhập DecorAI" : "Tạo tài khoản mới"}
          </h1>
          <p className="mt-1 text-xs text-[#7A7168]">
            Đăng nhập nhanh bằng Google, Facebook hoặc email.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 rounded-xl bg-[#F2EDE5] p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setError(null);
              setNotice(null);
            }}
            className={`rounded-lg py-2 transition ${
              tab === "login"
                ? "bg-white text-[#262320] shadow-sm"
                : "text-[#6E655D]"
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setError(null);
              setNotice(null);
            }}
            className={`rounded-lg py-2 transition ${
              tab === "register"
                ? "bg-white text-[#262320] shadow-sm"
                : "text-[#6E655D]"
            }`}
          >
            Đăng ký
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[#E7C2B5] bg-[#FDF2EE] px-3.5 py-2.5 text-xs text-[#8F3D23]">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 rounded-xl border border-[#E8D5A8] bg-[#FFF8EA] px-3.5 py-2.5 text-xs leading-relaxed text-[#7A5311]">
            {notice}
          </div>
        )}

        {/* Đăng nhập nhanh bằng Google / Facebook */}
        <div className="mt-5">
          <SocialAuthButtons
            mode={tab}
            onSuccess={redirectAfterAuth}
            onError={(msg) => {
              setNotice(null);
              setError(msg);
            }}
            onNotice={(msg) => {
              setError(null);
              setNotice(msg);
            }}
          />
        </div>

        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#9A9087]">
          <span className="h-px flex-1 bg-[#E6E0D6]" />
          <span>hoặc bằng email</span>
          <span className="h-px flex-1 bg-[#E6E0D6]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === "register" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#574F47]">
                Họ và tên
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="VD: Nguyễn Thu Trang"
                className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#5C6F5B]"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#574F47]">
              Email
            </label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#5C6F5B]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#574F47]">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full rounded-xl border border-[#DDD6CA] bg-[#FAF8F5] px-3.5 py-2.5 text-sm outline-none focus:border-[#5C6F5B]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#262320] py-2.5 text-sm font-semibold text-white transition hover:bg-[#3B3631] disabled:opacity-60"
          >
            {tab === "login" ? (
              <LogIn className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {submitting
              ? "Đang xử lý..."
              : tab === "login"
              ? "Đăng nhập"
              : "Tạo tài khoản"}
          </button>
        </form>

        {tab === "login" && (
          <div className="mt-5 rounded-xl bg-[#FAF8F5] p-3 text-xs text-[#6E655D]">
            <div className="font-semibold text-[#4A423A]">Tài khoản demo (seed):</div>
            <div className="mt-1 space-y-0.5 font-mono text-[11px]">
              <div>Admin: admin@decorai.local / Admin@123</div>
              <div>Khách: customer@decorai.local / Customer@123</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
