import { useEffect, useRef, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { fetchAuthProviders } from "../lib/api";
import type { AuthProvidersResponse, AuthUser } from "../types";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            options: {
              theme?: string;
              size?: string;
              width?: number;
              text?: string;
              shape?: string;
              locale?: string;
            }
          ) => void;
        };
      };
    };
    FB?: {
      init: (cfg: { appId: string; cookie?: boolean; xfbml?: boolean; version: string }) => void;
      login: (
        cb: (resp: { authResponse?: { accessToken?: string } }) => void,
        opts?: { scope: string }
      ) => void;
    };
    fbAsyncInit?: () => void;
  }
}

function loadScript(id: string, src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.getElementById(id) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.loaded === "true") resolve();
      else existing.addEventListener("load", () => resolve(), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = id;
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => reject(new Error(`Không tải được SDK: ${src}`));
    document.head.appendChild(script);
  });
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.268h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"
      />
    </svg>
  );
}

interface Props {
  onSuccess: (user: AuthUser) => void;
  onError: (message: string) => void;
  onNotice: (message: string) => void;
  mode: "login" | "register";
}

export function SocialAuthButtons({ onSuccess, onError, onNotice, mode }: Props) {
  const { loginWithGoogle, loginWithFacebook } = useAuth();
  const [providers, setProviders] = useState<AuthProvidersResponse | null>(null);
  const [googleReady, setGoogleReady] = useState(false);
  const [fbLoading, setFbLoading] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const authGoogleRef = useRef(loginWithGoogle);
  authGoogleRef.current = loginWithGoogle;

  useEffect(() => {
    fetchAuthProviders()
      .then(setProviders)
      .catch(() =>
        setProviders({
          google: { enabled: false },
          facebook: { enabled: false },
        })
      );
  }, []);

  // Khởi tạo nút Google Identity Services thật khi backend đã có GOOGLE_CLIENT_ID
  useEffect(() => {
    const clientId = providers?.google.client_id;
    if (!providers?.google.enabled || !clientId || !googleBtnRef.current) return;

    let cancelled = false;
    loadScript("google-gis-sdk", "https://accounts.google.com/gsi/client")
      .then(() => {
        if (cancelled || !window.google || !googleBtnRef.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (resp) => {
            if (!resp.credential) {
              onError("Không nhận được credential từ Google.");
              return;
            }
            try {
              const user = await authGoogleRef.current(resp.credential);
              onSuccess(user);
            } catch (err) {
              onError(err instanceof Error ? err.message : "Đăng nhập Google thất bại.");
            }
          },
        });
        googleBtnRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: "outline",
          size: "large",
          width: Math.min(360, googleBtnRef.current.parentElement?.clientWidth || 340),
          text: mode === "register" ? "signup_with" : "continue_with",
          shape: "pill",
          locale: "vi",
        });
        setGoogleReady(true);
      })
      .catch((err: Error) => onError(err.message));

    return () => {
      cancelled = true;
    };
  }, [providers?.google.enabled, providers?.google.client_id, mode]);

  const handleFacebookClick = async () => {
    const appId = providers?.facebook.client_id;
    if (!providers?.facebook.enabled || !appId) {
      onNotice(
        "Chưa cấu hình FACEBOOK_APP_ID và FACEBOOK_APP_SECRET trong backend/.env. Xem hướng dẫn tại docs/02_oauth_setup_guide.md để bật đăng nhập Facebook."
      );
      return;
    }

    setFbLoading(true);
    try {
      await loadScript("facebook-jssdk", "https://connect.facebook.net/vi_VN/sdk.js");
      if (!window.FB) throw new Error("Không khởi tạo được Facebook SDK.");
      window.FB.init({ appId, cookie: false, xfbml: false, version: "v20.0" });

      window.FB.login(
        async (resp) => {
          const accessToken = resp.authResponse?.accessToken;
          if (!accessToken) {
            setFbLoading(false);
            return;
          }
          try {
            const user = await loginWithFacebook(accessToken);
            onSuccess(user);
          } catch (err) {
            onError(err instanceof Error ? err.message : "Đăng nhập Facebook thất bại.");
          } finally {
            setFbLoading(false);
          }
        },
        { scope: "public_profile,email" }
      );
    } catch (err) {
      setFbLoading(false);
      onError(err instanceof Error ? err.message : "Lỗi kết nối Facebook.");
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Google / Gmail */}
      <div className={providers?.google.enabled ? "flex justify-center" : ""}>
        {providers?.google.enabled && (
          <div ref={googleBtnRef} className={googleReady ? "w-full flex justify-center" : "hidden"} />
        )}
        {(!providers?.google.enabled || !googleReady) && (
          <button
            type="button"
            onClick={() =>
              onNotice(
                "Chưa cấu hình GOOGLE_CLIENT_ID trong backend/.env. Xem hướng dẫn tại docs/02_oauth_setup_guide.md để bật đăng nhập Google / Gmail."
              )
            }
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#DDD6CA] bg-white px-4 py-2.5 text-sm font-medium text-[#262320] transition hover:border-[#B8AEA0] hover:bg-[#FAF8F5]"
          >
            <GoogleIcon />
            <span>
              {mode === "register" ? "Đăng ký nhanh với Google" : "Tiếp tục với Google"}
            </span>
          </button>
        )}
      </div>

      {/* Facebook */}
      <button
        type="button"
        disabled={fbLoading}
        onClick={handleFacebookClick}
        className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#DDD6CA] bg-white px-4 py-2.5 text-sm font-medium text-[#262320] transition hover:border-[#1877F2]/50 hover:bg-[#F4F8FF] disabled:opacity-60"
      >
        <FacebookIcon />
        <span>
          {fbLoading
            ? "Đang kết nối Facebook..."
            : mode === "register"
            ? "Đăng ký nhanh với Facebook"
            : "Tiếp tục với Facebook"}
        </span>
      </button>
    </div>
  );
}
