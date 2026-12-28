import secrets
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.models.models import User
from app.schemas.schemas import (
    AuthProvidersResponse,
    AuthResponse,
    LoginRequest,
    OAuthFacebookRequest,
    OAuthGoogleRequest,
    OAuthProviderStatus,
    RegisterRequest,
    UserOut,
)

router = APIRouter()


def _user_to_out(user: User) -> UserOut:
    return UserOut(
        id=str(user.id),
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        auth_provider=user.auth_provider or "local",
        avatar_url=user.avatar_url,
    )


def _issue_auth_response(user: User) -> AuthResponse:
    token = create_access_token(str(user.id), user.role, {"email": user.email})
    return AuthResponse(access_token=token, user=_user_to_out(user))


def _find_or_create_oauth_user(
    db: Session,
    provider: str,
    provider_user_id: str,
    email: str,
    full_name: str,
    avatar_url: Optional[str] = None,
) -> User:
    email_norm = email.strip().lower()
    # Ưu tiên tìm theo cặp (auth_provider, provider_user_id)
    user = db.scalar(
        select(User).where(
            User.auth_provider == provider,
            User.provider_user_id == provider_user_id,
        )
    )
    # Nếu chưa có, liên kết theo email trùng khớp (KHÔNG hạ quyền admin nếu có)
    if not user:
        user = db.scalar(select(User).where(User.email == email_norm))

    if user:
        if not user.is_active:
            raise HTTPException(status_code=403, detail="Tài khoản đã bị vô hiệu hóa.")
        if not user.provider_user_id and user.auth_provider == "local":
            user.provider_user_id = provider_user_id
        if avatar_url and not user.avatar_url:
            user.avatar_url = avatar_url
        db.commit()
        db.refresh(user)
        return user

    user = User(
        full_name=(full_name or email_norm.split("@")[0]).strip()[:150],
        email=email_norm,
        # Mật khẩu ngẫu nhiên không dùng được cho đăng nhập thường
        password_hash=hash_password(secrets.token_urlsafe(32)),
        role="customer",
        auth_provider=provider,
        provider_user_id=provider_user_id,
        avatar_url=avatar_url,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("/auth/providers", response_model=AuthProvidersResponse, tags=["Auth"])
def get_auth_providers():
    """Trả về trạng thái cấu hình OAuth công khai (chỉ lộ Client ID / App ID, KHÔNG lộ secret)."""
    return AuthProvidersResponse(
        google=OAuthProviderStatus(
            enabled=settings.is_google_oauth_enabled,
            client_id=settings.GOOGLE_CLIENT_ID if settings.is_google_oauth_enabled else None,
        ),
        facebook=OAuthProviderStatus(
            enabled=settings.is_facebook_oauth_enabled,
            client_id=settings.FACEBOOK_APP_ID if settings.is_facebook_oauth_enabled else None,
        ),
    )


@router.post("/auth/register", response_model=AuthResponse, status_code=201, tags=["Auth"])
def register(payload: RegisterRequest, db: Optional[Session] = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL để đăng ký tài khoản.")

    exists = db.scalar(select(User).where(User.email == payload.email.lower()))
    if exists:
        raise HTTPException(status_code=409, detail="Email đã được đăng ký.")

    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        role="customer",
        auth_provider="local",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _issue_auth_response(user)


@router.post("/auth/login", response_model=AuthResponse, tags=["Auth"])
def login(payload: LoginRequest, db: Optional[Session] = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL để đăng nhập.")

    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email hoặc mật khẩu không đúng.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Tài khoản đã bị vô hiệu hóa.")

    return _issue_auth_response(user)


@router.post("/auth/oauth/google", response_model=AuthResponse, tags=["Auth"])
def oauth_google_login(payload: OAuthGoogleRequest, db: Optional[Session] = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL.")
    if not settings.is_google_oauth_enabled:
        raise HTTPException(
            status_code=503,
            detail="Chưa cấu hình GOOGLE_CLIENT_ID trong backend/.env để bật đăng nhập Google.",
        )

    try:
        from google.auth.transport import requests as google_requests
        from google.oauth2 import id_token as google_id_token

        id_info = google_id_token.verify_oauth2_token(
            payload.credential,
            google_requests.Request(),
            settings.GOOGLE_CLIENT_ID,
        )
    except Exception:
        raise HTTPException(status_code=401, detail="Token Google không hợp lệ hoặc đã hết hạn.")

    if not id_info.get("email_verified", False):
        raise HTTPException(status_code=401, detail="Email Google chưa được xác minh.")

    email = id_info.get("email")
    sub = id_info.get("sub")
    if not email or not sub:
        raise HTTPException(status_code=401, detail="Không lấy được thông tin tài khoản từ Google.")

    user = _find_or_create_oauth_user(
        db=db,
        provider="google",
        provider_user_id=str(sub),
        email=email,
        full_name=id_info.get("name") or email.split("@")[0],
        avatar_url=id_info.get("picture"),
    )
    return _issue_auth_response(user)


@router.post("/auth/oauth/facebook", response_model=AuthResponse, tags=["Auth"])
async def oauth_facebook_login(payload: OAuthFacebookRequest, db: Optional[Session] = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL.")
    if not settings.is_facebook_oauth_enabled:
        raise HTTPException(
            status_code=503,
            detail="Chưa cấu hình FACEBOOK_APP_ID và FACEBOOK_APP_SECRET trong backend/.env.",
        )

    app_token = f"{settings.FACEBOOK_APP_ID}|{settings.FACEBOOK_APP_SECRET}"
    async with httpx.AsyncClient(timeout=15.0) as client:
        debug_resp = await client.get(
            "https://graph.facebook.com/debug_token",
            params={"input_token": payload.access_token, "access_token": app_token},
        )
        if debug_resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Không xác minh được token Facebook.")

        debug_data = debug_resp.json().get("data", {})
        if not debug_data.get("is_valid") or str(debug_data.get("app_id")) != str(settings.FACEBOOK_APP_ID):
            raise HTTPException(status_code=401, detail="Token Facebook không hợp lệ hoặc sai ứng dụng.")

        profile_resp = await client.get(
            "https://graph.facebook.com/me",
            params={
                "fields": "id,name,email,picture.type(large)",
                "access_token": payload.access_token,
            },
        )
        if profile_resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Không lấy được hồ sơ người dùng Facebook.")
        profile = profile_resp.json()

    fb_id = profile.get("id")
    email = profile.get("email")
    if not fb_id:
        raise HTTPException(status_code=401, detail="Thiếu mã tài khoản Facebook.")
    if not email:
        raise HTTPException(
            status_code=400,
            detail="Tài khoản Facebook chưa cấp quyền Email. Vui lòng cho phép chia sẻ Email hoặc đăng nhập bằng Google / Email.",
        )

    avatar = profile.get("picture", {}).get("data", {}).get("url")
    user = _find_or_create_oauth_user(
        db=db,
        provider="facebook",
        provider_user_id=str(fb_id),
        email=email,
        full_name=profile.get("name") or email.split("@")[0],
        avatar_url=avatar,
    )
    return _issue_auth_response(user)


@router.get("/auth/me", response_model=UserOut, tags=["Auth"])
def get_me(current_user: User = Depends(get_current_user)):
    return _user_to_out(current_user)
