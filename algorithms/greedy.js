
const validateInput = require("./validateInput");

function greedy(campaigns, budget) {

    // Validate the input
    validateInput(campaigns, budget);

    // Create a copy so the original array is not modified
    const sortedCampaigns = [...campaigns];

    // Sort campaigns by revenue-to-cost ratio (highest first)
    sortedCampaigns.sort((a, b) => {
        return (b.revenue * a.cost) - (a.revenue * b.cost);
    });

    let totalCost = 0;
    let totalRevenue = 0;
    const selected = [];

    // Select campaigns while staying within the budget
    for (const campaign of sortedCampaigns) {

        if (totalCost + campaign.cost <= budget) {
            selected.push(campaign.id);
            totalCost += campaign.cost;
            totalRevenue += campaign.revenue;
        }
    }

    return {
        selectedCampaigns: selected,
        totalCost,
        totalRevenue,
        unusedBudget: budget - totalCost
    };
}

module.exports = greedy;
