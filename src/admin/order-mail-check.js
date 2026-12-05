import { orderRequest } from "./order-api";

// Kiểm tra trạng thái Outlook của email 20 đơn gần nhất; hasIssues khi có thư bị trả về, lỗi hoặc chậm.
export async function checkRecentOrderMails() {
  const result = await orderRequest({ action: "checkAllOrderOutlook", limit: 20 });
  return { result, hasIssues: (result.bounced?.length || 0) + (result.failed?.length || 0) + (result.delayed?.length || 0) > 0 };
}
