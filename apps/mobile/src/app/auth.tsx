import { Redirect } from "expo-router";

/** kotes://auth?token=… mở từ trình duyệt: AuthProvider đã nhận token, ở đây chỉ đưa về trang chính. */
export default function AuthReturn() {
  return <Redirect href="/" />;
}
