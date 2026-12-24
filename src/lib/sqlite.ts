import { PrismaLibSql } from "@prisma/adapter-libsql";

/**
 * SQLite cho web và worker cùng mở một file.
 * - WAL: người đọc không chặn người ghi, nên lúc web chốt giao dịch worker vẫn đang đọc được.
 * - Chờ tối đa 5 giây khi tiến trình kia đang ghi, thay vì báo "database is locked" ngay.
 * - Chốt giao dịch lỗi thì hủy giao dịch đó. Bỏ quên nó là khóa ghi bị giữ mãi, mọi truy vấn
 *   về sau đều hỏng cho tới khi khởi động lại.
 */
export class SqliteAdapter extends PrismaLibSql {
  override createClient(config: Parameters<PrismaLibSql["createClient"]>[0]) {
    const client = super.createClient({ ...config, timeout: 5000 });
    client.execute("PRAGMA journal_mode=WAL").catch(() => {
      // Ổ đĩa không hỗ trợ (ổ mạng): vẫn chạy kiểu cũ.
    });
    const begin = client.transaction.bind(client);
    client.transaction = async (...args: Parameters<typeof begin>) => {
      const tx = await begin(...args);
      const commit = tx.commit.bind(tx);
      tx.commit = async () => {
        try {
          await commit();
        } catch (err) {
          tx.close();
          throw err;
        }
      };
      return tx;
    };
    return client;
  }
}
