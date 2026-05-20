import type { DashboardSummary } from "@/lib/csv/types";
import type { InsightsSummary } from "@/lib/csv/insights";
import type { LiveSpendingSnapshot } from "@/lib/csv/spending-live";

export type AiGoal = {
  id: string;
  title: string;
  action: string;
  timeframe: string;
  priority: "high" | "medium" | "low";
  emoji: string;
};

export type AiGoalsResult = {
  goals: AiGoal[];
  summary: string;
  source: "openrouter" | "rules";
};

export async function generateAiGoals(input: {
  dashboard: DashboardSummary;
  insights: InsightsSummary;
  live: LiveSpendingSnapshot;
}): Promise<AiGoalsResult> {
  const key = process.env.OPENROUTER_API_KEY;
  if (key) {
    try {
      return await fetchOpenRouterGoals(key, input);
    } catch {
      // fall through to rules
    }
  }
  return buildRuleBasedGoals(input);
}

async function fetchOpenRouterGoals(
  apiKey: string,
  input: {
    dashboard: DashboardSummary;
    insights: InsightsSummary;
    live: LiveSpendingSnapshot;
  },
): Promise<AiGoalsResult> {
  const model = process.env.OPENROUTER_MODEL ?? "openrouter/auto";
  const payload = buildPromptPayload(input);

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "X-Title": "Hisab Kitaab",
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "You are a friendly Pakistani personal finance coach. Respond ONLY with valid JSON: {\"summary\":\"one sentence\",\"goals\":[{\"title\":\"\",\"action\":\"\",\"timeframe\":\"\",\"priority\":\"high|medium|low\",\"emoji\":\"\"}]}. Max 4 goals. Use PKR. Be concise, Gen Z friendly, mention Hisab/Kifayat/Sarmaya lightly.",
        },
        { role: "user", content: JSON.stringify(payload) },
      ],
      response_format: { type: "json_object" },
      max_tokens: 600,
    }),
  });

  if (!res.ok) throw new Error(`OpenRouter ${res.status}`);
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error("Empty AI response");

  const parsed = JSON.parse(text) as { summary?: string; goals?: AiGoal[] };
  const goals = (parsed.goals ?? []).slice(0, 4).map((g, i) => ({
    id: `ai-${i}`,
    title: g.title ?? "Goal",
    action: g.action ?? "",
    timeframe: g.timeframe ?? "This month",
    priority: (g.priority as AiGoal["priority"]) ?? "medium",
    emoji: g.emoji ?? "🎯",
  }));

  return {
    goals: goals.length ? goals : buildRuleBasedGoals(input).goals,
    summary: parsed.summary ?? "Your next moves, simplified.",
    source: "openrouter",
  };
}

function buildPromptPayload(input: {
  dashboard: DashboardSummary;
  insights: InsightsSummary;
  live: LiveSpendingSnapshot;
}) {
  return {
    savingsRate: input.dashboard.savingsRate,
    netSavings: input.dashboard.netSavings,
    avgMonthlyIncome: input.insights.avgMonthlyIncome,
    avgMonthlyExpense: input.insights.avgMonthlyExpense,
    dailyBurn: input.live.dailyBurnRate,
    pulse: input.live.pulse,
    topPaymentTypes: input.insights.paymentTypeRanks.slice(0, 5).map((p) => ({
      type: p.label,
      out: p.amountOut,
      in: p.amountIn,
      pct: p.percentOfOutflow,
    })),
    topSpendCategories: input.insights.spendingRanks.slice(0, 4),
    savingsTips: input.insights.savingsOpportunities.map((s) => s.title),
    investmentLow: input.dashboard.investmentCapacity.low,
    investmentHigh: input.dashboard.investmentCapacity.high,
  };
}

function buildRuleBasedGoals(input: {
  dashboard: DashboardSummary;
  insights: InsightsSummary;
  live: LiveSpendingSnapshot;
}): AiGoalsResult {
  const goals: AiGoal[] = [];
  const fundOut = input.insights.paymentTypeRanks.find((p) => p.paymentType === "fund_transfer");
  const cardPos = input.insights.paymentTypeRanks.filter((p) =>
    ["card", "pos"].includes(p.paymentType),
  );
  const cardPosTotal = cardPos.reduce((s, p) => s + p.amountOut, 0);

  if (fundOut && fundOut.percentOfOutflow > 30) {
    goals.push({
      id: "g1",
      title: "Batch your transfers",
      action: `Fund transfers are ${fundOut.percentOfOutflow}% of outflow. Pick one Raast day per week.`,
      timeframe: "Next 30 days",
      priority: "high",
      emoji: "📤",
    });
  }

  if (cardPosTotal > 0) {
    goals.push({
      id: "g2",
      title: "Card + POS cap",
      action: `Set a Rs. ${Math.round(cardPosTotal / (input.dashboard.monthly.length || 1) * 0.9).toLocaleString()} monthly limit on card/POS.`,
      timeframe: "Next month",
      priority: "medium",
      emoji: "💳",
    });
  }

  if (input.live.pulse === "hot") {
    goals.push({
      id: "g3",
      title: "Slow the burn",
      action: `7-day spend is above your average. Pause non-essential orders for 10 days.`,
      timeframe: "This week",
      priority: "high",
      emoji: "🔥",
    });
  }

  const topSave = input.insights.savingsOpportunities[0];
  if (topSave) {
    goals.push({
      id: "g4",
      title: topSave.title,
      action: topSave.tip,
      timeframe: "6 months",
      priority: "medium",
      emoji: topSave.emoji,
    });
  }

  if (input.dashboard.investmentCapacity.high > 0) {
    goals.push({
      id: "g5",
      title: "Start sarmaya",
      action: `Allocate Rs. ${input.dashboard.investmentCapacity.low.toLocaleString()}–${input.dashboard.investmentCapacity.high.toLocaleString()}/mo to savings or PSX after buffer.`,
      timeframe: "Monthly",
      priority: "low",
      emoji: "📈",
    });
  }

  return {
    goals: goals.slice(0, 4),
    summary: input.insights.moneyVibe,
    source: "rules",
  };
}
