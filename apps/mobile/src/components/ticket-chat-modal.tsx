import React, { useRef, useState, type ComponentRef } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SpringPressable } from "@/components/motion";
import {
  fetchLeadMessagesApi,
  sendLeadMessageApi,
  type MobileLead,
} from "@/services/api";
import { FONT_FAMILY, useAppColors } from "@/theme/tokens";

interface TicketChatModalProps {
  visible: boolean;
  lead: MobileLead | null;
  viewerRole: "seeker" | "owner";
  onClose: () => void;
}

export function TicketChatModal({
  visible,
  lead,
  viewerRole,
  onClose,
}: TicketChatModalProps) {
  const c = useAppColors();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const { data } = useQuery({
    queryKey: ["mobile-lead-messages", lead?.id],
    queryFn: () => fetchLeadMessagesApi(lead!.id),
    enabled: Boolean(visible && lead?.id),
    refetchInterval: visible ? 4000 : false,
  });

  if (!lead) return null;

  const status = data?.leadStatus ?? lead.status;
  const isClosed = ["closed", "booked", "rejected", "cancelled", "expired"].includes(status);
  const messages = data?.messages ?? [];

  async function handleSend() {
    if (!lead || !text.trim() || isClosed) return;
    setSending(true);
    try {
      await sendLeadMessageApi(lead.id, text.trim());
      setText("");
      await queryClient.invalidateQueries({ queryKey: ["mobile-lead-messages", lead.id] });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    } catch (err) {
      Alert.alert("Message Failed", err instanceof Error ? err.message : "Could not send message");
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: c.card,
              borderColor: c.borderSoft,
              paddingBottom: Math.max(insets.bottom + 12, 16),
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: c.borderSoft }]}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="chatbubbles-outline" size={16} color={c.aubergine} />
                <Text style={[styles.title, { color: c.text }]} numberOfLines={1}>
                  {lead.propertyTitle}
                </Text>
              </View>
              <Text style={[styles.subtitle, { color: c.textMuted }]}>
                Ticket #{lead.id.slice(0, 6).toUpperCase()} ·{" "}
                {status === "approved"
                  ? "Approved — ready to book (24h hold)"
                  : status === "visit_scheduled"
                    ? "Visit scheduled"
                    : status === "visited"
                      ? "Visit confirmed, awaiting approval"
                      : isClosed
                        ? `Closed (${status})`
                        : "Awaiting owner approval"}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={[styles.closeBtn, { backgroundColor: c.secondaryBg }]}>
              <Ionicons name="close" size={18} color={c.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            ref={scrollRef}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
            style={styles.messagesWrap}
            contentContainerStyle={{ gap: 10, paddingVertical: 14 }}
            showsVerticalScrollIndicator={false}
          >
            {messages.length === 0 ? (
              <Text style={[styles.emptyText, { color: c.textMuted }]}>
                Start chatting with the {viewerRole === "owner" ? "seeker" : "room owner"} about rules, move-in date, or visit timing.
              </Text>
            ) : (
              messages.map((m) => {
                if (m.senderRole === "system") {
                  return (
                    <View
                      key={m.id}
                      style={[styles.systemPill, { backgroundColor: c.secondaryBg }]}
                    >
                      <Text style={[styles.systemText, { color: c.aubergine }]}>
                        {m.body}
                      </Text>
                    </View>
                  );
                }
                const isMine = m.senderRole === viewerRole;
                return (
                  <View
                    key={m.id}
                    style={[
                      styles.bubble,
                      {
                        alignSelf: isMine ? "flex-end" : "flex-start",
                        backgroundColor: isMine ? c.aubergine : c.bg,
                        borderColor: isMine ? c.aubergine : c.borderSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.senderLabel,
                        { color: isMine ? c.headerSubtle : c.textMuted },
                      ]}
                    >
                      {m.senderName}
                    </Text>
                    <Text style={[styles.bubbleText, { color: isMine ? "#FFFFFF" : c.text }]}>
                      {m.body}
                    </Text>
                  </View>
                );
              })
            )}
          </ScrollView>

          {isClosed ? (
            <View style={[styles.closedBar, { backgroundColor: c.secondaryBg }]}>
              <Ionicons name="lock-closed-outline" size={14} color={c.textMuted} />
              <Text style={[styles.closedText, { color: c.textMuted }]}>
                This ticket is closed and read-only.
              </Text>
            </View>
          ) : (
            <View style={[styles.inputRow, { borderTopColor: c.borderSoft }]}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="Write a message..."
                placeholderTextColor={c.textSubtle}
                style={[styles.input, { borderColor: c.border, color: c.text, backgroundColor: c.bg }]}
              />
              <SpringPressable
                haptic
                onPress={() => void handleSend()}
                disabled={sending || !text.trim()}
                style={[
                  styles.sendBtn,
                  { backgroundColor: text.trim() ? c.aubergine : c.secondaryBg },
                ]}
              >
                <Ionicons name="send" size={16} color={text.trim() ? "#FFFFFF" : c.textSubtle} />
              </SpringPressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(36, 27, 47, 0.48)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    height: "78%",
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 15,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  messagesWrap: {
    flex: 1,
  },
  emptyText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: "center",
    paddingVertical: 28,
    paddingHorizontal: 16,
  },
  systemPill: {
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    maxWidth: "90%",
  },
  systemText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    textAlign: "center",
  },
  bubble: {
    maxWidth: "82%",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
  },
  senderLabel: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 10.5,
    marginBottom: 2,
  },
  bubbleText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
    lineHeight: 19,
  },
  closedBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 6,
  },
  closedText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontFamily: FONT_FAMILY.medium,
    fontSize: 14,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
