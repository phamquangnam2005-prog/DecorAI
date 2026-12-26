from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.models.models import User
from app.schemas.schemas import AuthResponse, LoginRequest, RegisterRequest, UserOut

router = APIRouter()


@router.post("/auth/register", response_model=AuthResponse, status_code=201, tags=["Auth"])
def register(payload: RegisterRequest, db: Optional[Session] = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL để đăng ký tài khoản.")

    exists = db.scalar(select(User).where(User.email == payload.email.lower()))
    if exists:
        raise HTTPException(status_code=409, detail="Email đã được đăng ký.")

    user = User(
        full_name=payload.full_name,
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        role="customer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(str(user.id), user.role, {"email": user.email})
    return AuthResponse(
        access_token=token,
        user=UserOut(id=str(user.id), full_name=user.full_name, email=user.email, role=user.role),
    )


@router.post("/auth/login", response_model=AuthResponse, tags=["Auth"])
def login(payload: LoginRequest, db: Optional[Session] = Depends(get_db)):
    if db is None:
        raise HTTPException(status_code=503, detail="Chưa cấu hình DATABASE_URL để đăng nhập.")

    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email hoặc mật khẩu không đúng.")

    token = create_access_token(str(user.id), user.role, {"email": user.email})
    return AuthResponse(
        access_token=token,
        user=UserOut(id=str(user.id), full_name=user.full_name, email=user.email, role=user.role),
    )
