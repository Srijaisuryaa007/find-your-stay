import React, { useEffect, useState } from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Ionicons from "@expo/vector-icons/Ionicons";
import Svg, { Path } from "react-native-svg";
import { BookingKey3D } from "@/components/booking-key-3d";
import { AppButton } from "@/components/ui/app-button";
import { FONT_FAMILY, RADIUS, SHADOW, useAppColors } from "@/theme/tokens";

export interface BookingReceiptData {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyCity: string;
  propertyArea: string;
  seekerName: string;
  seekerPhone: string;
  paymentMethod: "UPI" | "Card" | "NetBanking" | string;
  paymentRef: string;
  rentAmount: number;
  depositAmount: number;
  platformFee: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
  createdAt: string;
}

interface ThermalReceiptPrinterProps {
  visible: boolean;
  receipt: BookingReceiptData | null;
  onClose: () => void;
}

function buildSawtoothPath(width: number, teeth = 22, height = 10): string {
  const step = width / teeth;
  let d = `M 0 0 L ${width} 0 L ${width} ${height}`;
  for (let i = teeth; i > 0; i -= 1) {
    const midX = (i - 0.5) * step;
    const leftX = (i - 1) * step;
    d += ` L ${midX.toFixed(1)} 0 L ${leftX.toFixed(1)} ${height}`;
  }
  d += " Z";
  return d;
}

export function ThermalReceiptPrinter({
  visible,
  receipt,
  onClose,
}: ThermalReceiptPrinterProps) {
  const c = useAppColors();
  const [tornoff, setTornoff] = useState(false);
  const printY = useSharedValue(-360);
  const tearY = useSharedValue(0);
  const tearOpacity = useSharedValue(1);

  useEffect(() => {
    if (visible && receipt) {
      setTornoff(false);
      printY.value = -360;
      tearY.value = 0;
      tearOpacity.value = 1;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      printY.value = withTiming(0, {
        duration: 1200,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [visible, receipt, printY, tearY, tearOpacity]);

  const paperStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: printY.value + tearY.value }],
    opacity: tearOpacity.value,
  }));

  function handleTearOff() {
    if (tornoff) return;
    setTornoff(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    tearY.value = withTiming(90, { duration: 280, easing: Easing.in(Easing.quad) });
    tearOpacity.value = withTiming(0, { duration: 280 });
    setTimeout(() => {
      onClose();
    }, 300);
  }

  if (!receipt) return null;

  const formattedDate = new Date(receipt.createdAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.wrapper}>
          {/* Floating 3D Burnished Brass Key */}
          <View style={styles.keyHero}>
            <BookingKey3D size={84} />
          </View>

          {/* Printer Head Housing */}
          <View style={[styles.printerBody, SHADOW.lg, { backgroundColor: "#23192D", borderColor: "#4A3660" }]}>
            <View style={styles.printerTopRow}>
              <View style={styles.ledRow}>
                <View style={[styles.ledDot, { backgroundColor: "#10B981" }]} />
                <Text style={styles.printerBrand}>STAYFINDER THERMAL POS</Text>
              </View>
              <Text style={styles.printerModel}>SF-80MM</Text>
            </View>
            <View style={styles.slot} />
          </View>

          {/* Animated Receipt Paper */}
          <View style={styles.paperClip}>
            <Animated.View style={[styles.paperCard, paperStyle]}>
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.receiptHeader}>
                  <View style={[styles.paidBadge, { backgroundColor: c.emeraldBg }]}>
                    <Ionicons name="checkmark-circle" size={14} color={c.emeraldText} />
                    <Text style={[styles.paidText, { color: c.emeraldText }]}>PAYMENT CONFIRMED</Text>
                  </View>
                  <Text style={styles.receiptTitle}>STAYFINDER INDIA</Text>
                  <Text style={styles.receiptMeta}>Ref: {receipt.paymentRef}</Text>
                  <Text style={styles.receiptMeta}>{formattedDate}</Text>
                </View>

                <View style={styles.dashedRule} />

                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>PROPERTY</Text>
                  <Text style={styles.boldValue}>{receipt.propertyTitle}</Text>
                  <Text style={styles.subValue}>
                    {receipt.propertyArea}, {receipt.propertyCity}
                  </Text>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>TENANT DETAILS</Text>
                  <View style={styles.row}>
                    <Text style={styles.monoLabel}>Name</Text>
                    <Text style={styles.monoVal}>{receipt.seekerName}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.monoLabel}>Phone</Text>
                    <Text style={styles.monoVal}>{receipt.seekerPhone}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.monoLabel}>Mode</Text>
                    <Text style={styles.monoVal}>{receipt.paymentMethod}</Text>
                  </View>
                </View>

                <View style={styles.dashedRule} />

                <View style={styles.section}>
                  <Text style={styles.sectionLabel}>CHARGES &amp; TAX</Text>
                  <View style={styles.row}>
                    <Text style={styles.monoLabel}>Monthly Rent</Text>
                    <Text style={styles.monoVal}>
                      ₹{receipt.rentAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.monoLabel}>Security Deposit</Text>
                    <Text style={styles.monoVal}>
                      ₹{receipt.depositAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.monoLabel}>Platform &amp; Verify Fee</Text>
                    <Text style={styles.monoVal}>
                      ₹{receipt.platformFee.toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.monoLabel}>GST (18% on fee)</Text>
                    <Text style={styles.monoVal}>
                      ₹{receipt.taxAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>

                <View style={styles.dashedRule} />

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>TOTAL PAID</Text>
                  <Text style={[styles.totalValue, { color: c.aubergine }]}>
                    ₹{receipt.totalAmount.toLocaleString("en-IN")}
                  </Text>
                </View>

                <Text style={styles.footerNote}>
                  Keep this receipt for move-in check-in. Protected by StayFinder DPDP Policy.
                </Text>
              </ScrollView>

              {/* Serrated Paper Bottom Edge */}
              <View style={styles.sawtoothWrap}>
                <Svg width={310} height={10} viewBox="0 0 310 10">
                  <Path d={buildSawtoothPath(310, 22, 10)} fill="#FFFDF7" />
                </Svg>
              </View>
            </Animated.View>
          </View>

          <AppButton
            label="Tear Off Receipt"
            onPress={handleTearOff}
            variant="accent"
            size="lg"
            leftIcon="cut-outline"
            style={styles.tearBtn}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(24, 15, 34, 0.78)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  wrapper: {
    width: 326,
    alignItems: "center",
  },
  keyHero: {
    marginBottom: -10,
    zIndex: 6,
  },
  printerBody: {
    width: "100%",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    zIndex: 4,
  },
  printerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  ledRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  ledDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  printerBrand: {
    fontFamily: FONT_FAMILY.bold,
    color: "#E9D5FF",
    fontSize: 11,
    letterSpacing: 1,
  },
  printerModel: {
    fontFamily: FONT_FAMILY.semiBold,
    color: "#9E8FB2",
    fontSize: 10,
  },
  slot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "#0D0812",
  },
  paperClip: {
    width: 310,
    overflow: "hidden",
    marginTop: -4,
    maxHeight: 440,
  },
  paperCard: {
    backgroundColor: "#FFFDF7",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#E5DFD3",
  },
  receiptHeader: {
    alignItems: "center",
    gap: 3,
  },
  paidBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 4,
  },
  paidText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  receiptTitle: {
    fontFamily: FONT_FAMILY.extraBold,
    fontSize: 15,
    color: "#1F1629",
    letterSpacing: 0.8,
  },
  receiptMeta: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: "#6B5E7B",
    fontVariant: ["tabular-nums"],
  },
  dashedRule: {
    borderBottomWidth: 1,
    borderBottomColor: "#D6CFC2",
    borderStyle: "dashed",
    marginVertical: 10,
  },
  section: {
    gap: 4,
    marginBottom: 4,
  },
  sectionLabel: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 10,
    color: "#8E809E",
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  boldValue: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: "#1F1629",
  },
  subValue: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 11,
    color: "#6B5E7B",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 1,
  },
  monoLabel: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    color: "#524663",
  },
  monoVal: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    color: "#1F1629",
    fontVariant: ["tabular-nums"],
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 2,
  },
  totalLabel: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 13,
    color: "#1F1629",
  },
  totalValue: {
    fontFamily: FONT_FAMILY.extraBold,
    fontSize: 18,
    fontVariant: ["tabular-nums"],
  },
  footerNote: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 10,
    color: "#7A6D8B",
    textAlign: "center",
    marginTop: 10,
    lineHeight: 14,
  },
  sawtoothWrap: {
    position: "absolute",
    left: -1,
    right: -1,
    bottom: -10,
    height: 10,
  },
  tearBtn: {
    marginTop: 22,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 26,
  },
});
