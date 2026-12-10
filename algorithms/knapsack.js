
const validateInput = require("./validateInput");

function knapsack(campaigns, budget) {

    validateInput(campaigns, budget);

    const n = campaigns.length;

    // Create a DP table with (n+1) rows and (budget+1) columns
    const dp = Array.from(
        { length: n + 1 },
        () => Array(budget + 1).fill(0)
    );

    // Fill the DP table
    for (let i = 1; i <= n; i++) {

        const campaign = campaigns[i - 1];

        for (let w = 0; w <= budget; w++) {

            // Option 1: Do not select the campaign
            dp[i][w] = dp[i - 1][w];

            // Option 2: Select the campaign if it fits
            if (campaign.cost <= w) {

                const includeRevenue =
                    campaign.revenue +
                    dp[i - 1][w - campaign.cost];

                dp[i][w] = Math.max(
                    dp[i][w],
                    includeRevenue
                );
            }
        }
    }

    // Maximum possible revenue
    const totalRevenue = dp[n][budget];

    // Reconstruct the selected campaigns
    const selected = [];
    let remainingBudget = budget;

    for (let i = n; i > 0; i--) {

        if (dp[i][remainingBudget] !== dp[i - 1][remainingBudget]) {

            const campaign = campaigns[i - 1];

            selected.push(campaign.id);
            remainingBudget -= campaign.cost;
        }
    }

    selected.reverse();

    const selectedIds = new Set(selected);

    const totalCost = campaigns
        .filter(campaign => selectedIds.has(campaign.id))
        .reduce((sum, campaign) => sum + campaign.cost, 0);

    return {
        selectedCampaigns: selected,
        totalCost,
        totalRevenue,
        unusedBudget: budget - totalCost
    };
}

module.exports = knapsack;
