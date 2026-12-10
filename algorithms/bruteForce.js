
const validateInput = require("./validateInput");

function bruteForce(campaigns, budget) {
    validateInput(campaigns, budget);

    let bestRevenue = 0;
    let bestCost = 0;
    let bestSelected = [];

    function findCombinations(index, currentCost, currentRevenue, selected) {

        // All campaigns have been considered
        if (index === campaigns.length) {

            if (currentRevenue > bestRevenue) {
                bestRevenue = currentRevenue;
                bestCost = currentCost;
                bestSelected = [...selected];
            }

            return;
        }

        const campaign = campaigns[index];

        // Option 1: Exclude the campaign
        findCombinations(
            index + 1,
            currentCost,
            currentRevenue,
            selected
        );

        // Option 2: Include the campaign if it fits the budget
        if (currentCost + campaign.cost <= budget) {
            selected.push(campaign.id);

            findCombinations(
                index + 1,
                currentCost + campaign.cost,
                currentRevenue + campaign.revenue,
                selected
            );

            selected.pop();
        }
    }

    findCombinations(0, 0, 0, []);

    return {
        selectedCampaigns: bestSelected,
        totalCost: bestCost,
        totalRevenue: bestRevenue,
        unusedBudget: budget - bestCost
    };
}

module.exports = bruteForce;
