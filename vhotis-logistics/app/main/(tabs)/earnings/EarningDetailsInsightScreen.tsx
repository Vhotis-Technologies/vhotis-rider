import {
  StyleSheet,
  View,
  SectionList,
  Pressable,
  ActivityIndicator,
} from "react-native";
import React, { useEffect } from "react";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { formatCurrency } from "@/app/utils/formatters";
import { EarningInsightItem } from "@/app/interfaces/EarningsInterface";
import { useEarnings } from "@/app/hook/useEarnings";
import { useLazyGetDailyInsightsQuery } from "@/app/store/apis/earningsApi";

// Helper function to map earning labels to icon details
const getEarningIconDetails = (label: string, color: string) => {
  const labelLower = label.toLowerCase();

  if (labelLower.includes("tip")) {
    return { icon: "cash-multiple", color: color };
  } else if (labelLower.includes("delivery") || labelLower.includes("fare")) {
    return { icon: "truck-delivery", color: color };
  } else if (labelLower.includes("bonus") || labelLower.includes("promotion")) {
    return { icon: "gift", color: color };
  } else if (labelLower.includes("surge")) {
    return { icon: "trending-up", color: color };
  } else if (labelLower.includes("referral")) {
    return { icon: "account-plus", color: color };
  } else {
    return { icon: "currency-usd", color: color };
  }
};

const EarningDetailsInsightScreen = () => {
  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");
  const borderColor = useThemeColor({}, "borders");
  const iconColor = useThemeColor({}, "icons");

  const { getCurrentWeekDates } = useEarnings();
  const [fetchInsights, { data: insightsData, isLoading }] =
    useLazyGetDailyInsightsQuery();

  // Fetch insights on mount
  useEffect(() => {
    const { startDate, endDate } = getCurrentWeekDates();
    fetchInsights({ startDate, endDate });
  }, []);

  // Transform API data to section list format
  const earningInsightData: { title: string; data: EarningInsightItem[] }[] =
    insightsData?.insights || [];

  // Calculate total earnings from API data or return 0
  const totalEarnings = insightsData?.totalAmount || 0;

  const renderEarningItem = ({ item }: { item: EarningInsightItem }) => {
    const iconDetails = getEarningIconDetails(item.label, iconColor);

    return (
      <View style={[styles.earningItem, { borderColor }]}>
        <View style={styles.itemLeft}>
          <MaterialCommunityIcons
            name={iconDetails.icon as any}
            size={24}
            color={iconDetails.color}
          />
          <View style={styles.itemTextContainer}>
            <StyledText variant="bodyLarge" style={styles.itemLabel}>
              {item.label}
            </StyledText>
            {item.description && (
              <StyledText variant="bodySmall" style={styles.itemDescription}>
                {item.description}
              </StyledText>
            )}
          </View>
        </View>
        <StyledText variant="titleMedium" style={styles.itemAmount}>
          {formatCurrency(item.amount)}
        </StyledText>
      </View>
    );
  };

  const renderSectionHeader = ({ section }: { section: { title: string } }) => (
    <View style={[styles.sectionHeader, { borderColor }]}>
      <StyledText variant="titleMedium" style={styles.sectionTitle}>
        {section.title}
      </StyledText>
    </View>
  );

  const renderListFooter = () => (
    <View style={[styles.summaryContainer, { borderColor }]}>
      <View style={styles.summaryRow}>
        <StyledText variant="headlineSmall" style={styles.summaryLabel}>
          Total Weekly Earnings
        </StyledText>
        <StyledText variant="headlineSmall" style={styles.summaryAmount}>
          {formatCurrency(totalEarnings)}
        </StyledText>
      </View>
    </View>
  );

  // Show loading state
  if (isLoading) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor, justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#4285F4" />
      </View>
    );
  }

  // Show empty state if no data
  if (!earningInsightData || earningInsightData.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <View style={[styles.header, { borderColor }]}>
          {router.canGoBack() && (
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <MaterialCommunityIcons
                name="arrow-left"
                size={24}
                color={iconColor}
              />
            </Pressable>
          )}
          <StyledText variant="headlineMedium" style={styles.headerTitle}>
            Earning Insights
          </StyledText>
        </View>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
        >
          <StyledText
            variant="titleLarge"
            style={{ textAlign: "center", marginBottom: 10 }}
          >
            No detailed insights available
          </StyledText>
          <StyledText variant="bodyMedium" style={{ textAlign: "center" }}>
            No earnings data for this week
          </StyledText>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      {/* Header */}
      <View style={[styles.header, { borderColor }]}>
        {router.canGoBack() && (
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <MaterialCommunityIcons
              name="arrow-left"
              size={24}
              color={iconColor}
            />
          </Pressable>
        )}
        <StyledText variant="headlineMedium" style={styles.headerTitle}>
          Earning Insights
        </StyledText>
      </View>

      {/* Week Range */}
      <View style={styles.weekRangeContainer}>
        <StyledText variant="bodyMedium" style={styles.weekRange}>
          {getCurrentWeekDates().startDate} - {getCurrentWeekDates().endDate}
        </StyledText>
      </View>

      {/* SectionList */}
      <SectionList
        sections={earningInsightData}
        keyExtractor={(item) => item.id}
        renderItem={renderEarningItem}
        renderSectionHeader={renderSectionHeader}
        ListFooterComponent={renderListFooter}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
};

export default EarningDetailsInsightScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontWeight: "600",
    flex: 1,
    textAlign: "center",
  },
  placeholder: {
    width: 40,
  },
  weekRangeContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  weekRange: {
    opacity: 0.7,
  },
  listContainer: {
    paddingBottom: 20,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  sectionTitle: {
    fontWeight: "600",
  },
  earningItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginHorizontal: 10,
    marginVertical: 4,
  },
  itemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  itemTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  itemLabel: {
    fontWeight: "500",
  },
  itemDescription: {
    opacity: 0.7,
    marginTop: 2,
  },
  itemAmount: {
    fontWeight: "600",
  },
  summaryContainer: {
    marginHorizontal: 10,
    marginTop: 20,
    padding: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontWeight: "600",
  },
  summaryAmount: {
    fontWeight: "700",
  },
});
