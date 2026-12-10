
const readline = require("node:readline/promises");
const { stdin: input, stdout: output } = require("node:process");

const greedy = require("../algorithms/greedy");
const knapsack = require("../algorithms/knapsack");

const rl = readline.createInterface({ input, output });

async function main() {

    console.log("===== AdPack: Campaign Budget Optimizer =====");

    // Get total budget
    const budget = Number(
        await rl.question("Enter your total budget: ")
    );

    // Get number of campaigns
    const n = Number(
        await rl.question("Enter number of campaigns: ")
    );

    const campaigns = [];

    // Get campaign details
    for (let i = 0; i < n; i++) {

        console.log(`\nEnter details for Campaign ${i + 1}`);

        const id = await rl.question("Campaign ID: ");

        const cost = Number(
            await rl.question("Campaign Cost: ")
        );

        const revenue = Number(
            await rl.question("Expected Revenue: ")
        );

        campaigns.push({
            id,
            cost,
            revenue
        });
    }

    // Run Greedy algorithm
    const greedyResult = greedy(campaigns, budget);

    // Run Dynamic Programming algorithm
    const dpResult = knapsack(campaigns, budget);

    // Display results
    console.log("\n========== GREEDY RESULT ==========");
    console.log("Selected Campaigns:", greedyResult.selectedCampaigns);
    console.log("Total Cost:", greedyResult.totalCost);
    console.log("Total Revenue:", greedyResult.totalRevenue);
    console.log("Unused Budget:", greedyResult.unusedBudget);

    console.log("\n========== DYNAMIC PROGRAMMING RESULT ==========");
    console.log("Selected Campaigns:", dpResult.selectedCampaigns);
    console.log("Total Cost:", dpResult.totalCost);
    console.log("Total Revenue:", dpResult.totalRevenue);
    console.log("Unused Budget:", dpResult.unusedBudget);

    console.log("\n========== COMPARISON ==========");
    console.log(
        "Revenue Difference:",
        dpResult.totalRevenue - greedyResult.totalRevenue
    );

    rl.close();
}

main().catch(error => {
    console.log("Error:", error.message);
    rl.close();
});
