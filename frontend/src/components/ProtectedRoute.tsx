import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: {
  children: ReactNode;
  requireAdmin?: boolean;
}) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-[#7A7168]">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#E7C2B5] bg-white p-8 shadow-sm">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF2EE] text-[#A23B2B]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-[#262320]">
            Không có quyền truy cập
          </h1>
          <p className="mt-2 text-sm text-[#6E655D]">
            Tài khoản <strong>{user.email}</strong> có vai trò{" "}
            <span className="font-semibold">{user.role}</span>, chỉ tài khoản{" "}
            <strong>Admin / Staff</strong> mới truy cập được khu vực quản trị.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              to="/"
              className="rounded-xl bg-[#262320] px-4 py-2 text-sm font-medium text-white hover:bg-[#3B3631]"
            >
              Về trang Khám phá
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-[#DDD6CA] px-4 py-2 text-sm font-medium text-[#574F47] hover:border-[#5C6F5B]"
            >
              Đổi tài khoản
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
