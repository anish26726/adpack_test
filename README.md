# adpack
# AdPack – Advertisement Campaign Budget Optimizer

## 1. Project Overview

AdPack is an advertisement campaign budget optimization system that selects the best combination of advertising campaigns to maximize expected revenue within a fixed budget.

The project implements and compares two algorithms:

- Greedy Algorithm
- 0/1 Knapsack using Dynamic Programming

## 2. Problem Statement

Given a set of advertising campaigns, where each campaign has a cost and expected revenue, and a fixed total budget, select a subset of campaigns that maximizes total revenue without exceeding the available budget.

Each campaign can either be selected once or not selected.

## 3. Objectives

- Optimize campaign selection within a given budget.
- Implement the Greedy approach.
- Implement the 0/1 Knapsack Dynamic Programming approach.
- Compare the performance and results of both algorithms.
- Display the selected campaigns, total cost and total revenue.

## 4. Technologies Used

- JavaScript
- Node.js
- Git and GitHub

## 5. Algorithms

### Greedy Algorithm

Sorts campaigns based on their revenue-to-cost ratio and selects campaigns while staying within the budget.

### Dynamic Programming – 0/1 Knapsack

Uses a DP table to find the maximum possible revenue while respecting the budget constraint.

## 6. Project Structure

```text
adpack/
├── algorithms/
│   ├── greedy.js
│   ├── knapsack.js
│   └── validateInput.js
├── tests/
│   └── algorithm-tests.js
└── README.md
```

Additional backend, frontend and benchmarking modules will be added during development.

## 7. How to Run

### Prerequisites

- Node.js
- Git

### Clone the repository

```bash
git clone https://github.com/nangunuripranitha-14/adpack.git
cd adpack
```

### Run the application

```bash
node tests/algorithm-tests.js
```

Enter the budget, number of campaigns, campaign IDs, costs and expected revenues when prompted.

## 8. Output

The application displays:

- Selected campaigns
- Total campaign cost
- Total expected revenue
- Unused budget
- Revenue difference between Greedy and Dynamic Programming

## 9. Team Development

The project is developed collaboratively, with separate responsibilities for:

- Algorithm implementation
- Backend development
- Frontend development

## 10. Future Enhancements

- Interactive web interface
- Backend API integration
- Algorithm performance benchmarking
- Visual comparison of Greedy and Dynamic Programming resultsAdvertisement Campaign Budget Optimization using Greedy and 0/1 Knapsack Dynamic Programming
