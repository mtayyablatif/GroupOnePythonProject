#  Your Financial Data, Made Conversational.

**A Python-based Financial Statement Analysis Dashboard with an Interactive Rule-Based Chatbot.**

What if you could upload a company's financial statements, explore its financial performance, and simply ask questions about the numbers?

This is a financial analysis tool designed to make financial statements easier to understand. It processes financial data, calculates key financial ratios, presents results through a dashboard, and allows users to interact with their financial information through a built-in chatbot.

---

## What Can this Do?

- **Financial Statement Processing:** Extracts financial information from uploaded Income Statements, Balance Sheets, and Cash Flow Statements.
- **Financial Ratio Analysis:** Calculates key profitability, liquidity, and leverage ratios.
- **Interactive Dashboard:** Presents financial information through organised tables, metrics, and visualisations.
- **Year-to-Year Comparison:** Helps users understand how financial performance changes over different years.
- **Financial Chatbot:** Allows users to ask questions about financial statement items and calculated ratios.
- **Missing Data Handling:** Allows users to identify and manually fill in financial information that is unavailable.

## Project Structure

The project is organised into separate Python files, with each file responsible for a particular task.

| File | Purpose |
|---|---|
| `app.py` | Main application file. Connects the different modules, handles user inputs and manages the overall workflow. |
| `extraction.py` | Processes uploaded financial statement files and extracts the relevant financial data. |
| `dashboard.py` | Calculates financial ratios and displays financial results through the dashboard. |
| `chatbot.py` | Handles user questions, identifies financial metrics, retrieves values and compares financial information across years. |

### Other Project Files

| File / Folder | Purpose |
|---|---|
| `requirements.txt` | Contains the Python libraries required to run the project, if included. |
| `README.md` | Provides project documentation and setup instructions. |
| Sample datasets | Provide example financial statements for testing the application. |

## How Does It Work?

**01 — Upload**

The user provides three financial statement files:
- Income Statement
- Balance Sheet
- Cash Flow Statement

**02 — Extract**

The extraction module reads the uploaded files and identifies relevant financial figures.

**03 — Analyse**

The dashboard module processes the extracted information and calculates financial ratios.

**04 — Visualise**

The dashboard presents the financial information in an organised and understandable format.

**05 — Ask**

The user can interact with the chatbot and ask questions such as:

- What is the company's revenue?
- What is the profit after tax?
- What is the current ratio?
- Compare total assets between 2022 and 2023.
- Has the company's profitability improved?

The chatbot retrieves the relevant information and provides a readable response.

## Meet the Chatbot

One of the key features is its built-in **rule-based financial chatbot**.

Rather than relying on an external AI API, the chatbot uses Python logic, keyword matching, and the financial data already processed by the application.

Its main functions include:

- **Metric Identification:** Recognises financial statement items and ratios using predefined keywords.
- **Year Identification:** Detects the financial years mentioned in a user's question.
- **Value Retrieval:** Retrieves the requested financial information from the available dataset.
- **Year Comparison:** Compares financial values across two different years.
- **Response Generation:** Formats the retrieved information into simple, readable answers.

The objective is straightforward: make financial information easier to access without requiring users to navigate through lengthy financial statements.

## Technologies Used

- **Python** — Core programming language.
- **Pandas** — Financial data processing and organisation.
- **NumPy** — Numerical calculations.
- **Matplotlib** — Data visualisation.
- **HTML**
- **CSS**
- **JS**

