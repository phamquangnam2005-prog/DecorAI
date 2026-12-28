# Hướng dẫn bật Đăng nhập nhanh Google (Gmail) & Facebook

Hệ thống đã tích hợp sẵn backend xác thực token thật (`POST /api/v1/auth/oauth/google` và `POST /api/v1/auth/oauth/facebook`) và nút bấm trên trang `/login`. Bạn chỉ cần tạo App miễn phí để lấy khóa và điền vào **`backend/.env`** *(tuyệt đối không commit khóa lên GitHub)*.

---

## 1. Bật đăng nhập Google (Gmail)

1. Truy cập [Google Cloud Console](https://console.cloud.google.com/) → tạo hoặc chọn 1 Project.
2. Vào **APIs & Services → OAuth consent screen** (hoặc **Google Auth Platform**):
   - Chọn **External**, điền tên app (`DecorAI`), email liên hệ.
   - Thêm các email muốn test vào mục **Test users** (khi app đang ở chế độ Testing).
3. Vào **Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins:** thêm `http://localhost:5173` *(và domain Vercel sau này khi deploy, vd `https://decor-ai.vercel.app`)*.
4. Copy **Client ID** (dạng `...apps.googleusercontent.com`) → dán vào `backend/.env`:
   ```env
   GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
   ```
5. Khởi động lại Backend → nút **Tiếp tục với Google** trên `/login` sẽ tự động chuyển sang nút Google chính thức.

---

## 2. Bật đăng nhập Facebook

1. Truy cập [Meta for Developers](https://developers.facebook.com/) → **My Apps → Create App**.
2. Chọn use case **Authenticate and request data from users with Facebook Login**.
3. Vào **Settings → Basic** → copy **App ID** và **App Secret**.
4. Vào **Facebook Login → Settings**:
   - Bật **Login with the JavaScript SDK** (chọn **Yes**).
   - Ở **Allowed Domains for the JavaScript SDK**, thêm `http://localhost:5173` *(lưu ý: Facebook có thể yêu cầu HTTPS khi deploy thật hoặc khi chạy một số chế độ)*.
   - Thêm quyền `email` và `public_profile`.
5. Dán vào `backend/.env`:
   ```env
   FACEBOOK_APP_ID=your-facebook-app-id
   FACEBOOK_APP_SECRET=your-facebook-app-secret
   ```
6. Khởi động lại Backend → nút **Tiếp tục với Facebook** sẽ kích hoạt Facebook Login popup.

> **Lưu ý bảo mật:** Không bao giờ đưa `FACEBOOK_APP_SECRET` ra Frontend hay gửi qua chat. Backend sẽ tự dùng nó để xác minh token trực tiếp với máy chủ Meta qua `/debug_token`.
