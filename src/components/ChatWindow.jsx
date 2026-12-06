import { useEffect } from "react";
import useChatConversation from "../hooks/useChatConversation";
import ChatChannelChooser from "./ChatChannelChooser";
import ChatPanel from "./ChatPanel";

// Khung chat (chọn kênh + trò chuyện AI) tách khỏi gói tải đầu: chỉ tải khi khách mở chat lần đầu.
// Giữ nguyên trạng thái hội thoại khi đóng/mở lại vì ChatButton giữ component này sau lần mở đầu.
export default function ChatWindow({ open, channel, path, zalo, onMetadata, onAI, onClose, ...panel }) {
  const conversation = useChatConversation(open && channel === "ai", path);
  const metadata = conversation.metadata;
  useEffect(() => { if (metadata) onMetadata?.(metadata); }, [metadata, onMetadata]);
  if (!open) return null;
  const { anchor, motion, dockSide, settings, id } = panel;
  if (channel === "choose") {
    return <ChatChannelChooser anchor={anchor} motion={motion} dockSide={dockSide} settings={settings} id={id} zalo={zalo} onAI={onAI} onClose={onClose} />;
  }
  const contactLinks = zalo ? [{ href: zalo }] : metadata?.links?.filter((link) => ["phone", "facebook", "contact"].includes(link.id)) || [];
  return <ChatPanel {...panel} conversation={conversation} onClose={onClose} contactLinks={contactLinks} />;
}
