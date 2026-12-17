// Mỗi lần sang trang khác, nội dung hiện nhẹ lên (đổi ngày, đổi tháng trong cùng trang thì không).
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
