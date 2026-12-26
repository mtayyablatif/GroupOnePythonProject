

# Words that match our 11 ratios
RATIO_WORDS = {
    "gross profit margin": "gross_profit_margin",
    "gross margin": "gross_profit_margin",
    "operating profit margin": "operating_profit_margin",
    "operating margin": "operating_profit_margin",
    "net profit margin": "net_profit_margin",
    "net margin": "net_profit_margin",
    "return on assets": "roa",
    "roa": "roa",
    "return on equity": "roe",
    "roe": "roe",
    "current ratio": "current_ratio",
    "quick ratio": "quick_ratio",
    "cash ratio": "cash_ratio",
    "debt to equity": "debt_to_equity",
    "debt-to-equity": "debt_to_equity",
    "debt ratio": "debt_ratio",
    "equity ratio": "equity_ratio",
}

# Words that match financial statement items 
DATA_WORDS = {
    "operating cash flow": "operating_cash_flow",
    "operating cash": "operating_cash_flow",
    "investing cash flow": "investing_cash_flow",
    "investing cash": "investing_cash_flow",
    "financing cash flow": "financing_cash_flow",
    "financing cash": "financing_cash_flow",
    "net change in cash": "net_change_in_cash",
    "net cash flow": "net_change_in_cash",
    "net cash": "net_change_in_cash",
    "gross profit": "gross_profit",
    "operating profit": "operating_profit",
    "profit before tax": "profit_before_tax",
    "profit after tax": "profit_after_tax",
    "net profit": "profit_after_tax",
    "net income": "profit_after_tax",
    "profit": "profit_after_tax",
    "cost of sales": "cost_of_sales",
    "operating expenses": "operating_expenses",
    "finance costs": "finance_costs",
    "tax expense": "tax_expense",
    "revenue": "revenue",
    "sales": "revenue",
    "receivables": "trade_receivables",
    "inventory": "inventory",
    "current assets": "current_assets",
    "non-current assets": "non_current_assets",
    "total assets": "total_assets",
    "assets": "total_assets",
    "current liabilities": "current_liabilities",
    "non-current liabilities": "non_current_liabilities",
    "total liabilities": "total_liabilities",
    "liabilities": "total_liabilities",
    "share capital": "share_capital",
    "retained earnings": "retained_earnings",
    "total equity": "total_equity",
    "equity": "total_equity",
    "cash": "cash_and_equivalents",
}

# Words that mean the user wants a comparison
COMPARE_WORDS = ["compare", "change", "increase", "decrease", "growth", "higher", "lower"]


# Function 1 (find_metric) -> Checks if the question asks for a ratio or a table figure.
def find_metric(q):
    for phrase in RATIO_WORDS:
        if phrase in q:
            return "ratio", RATIO_WORDS[phrase]
    for phrase in DATA_WORDS:
        if phrase in q:
            return "data", DATA_WORDS[phrase]
    return None, None


# Function 2 (compare_years) -> Compares two years and says if the value went up, down, or stayed same.
def compare_years(name, vals, y1, y2):
    v1 = vals[y1]
    v2 = vals[y2]
    if v1 is None or v2 is None:
        return name + ": missing data for " + y1 + " or " + y2 + "."
    if v2 > v1:
        return name + " went UP from " + str(v1) + " (" + y1 + ") to " + str(v2) + " (" + y2 + ")."
    if v2 < v1:
        return name + " went DOWN from " + str(v1) + " (" + y1 + ") to " + str(v2) + " (" + y2 + ")."
    return name + " stayed at " + str(v2) + " in " + y1 + " and " + y2 + "."


# Function 3 (reply) -> Main chatbot function that reads the user question and picks the best answer.
def reply(question, data, ratios, years):
    q = question.lower().strip()
    if q == "":
        return "Please type a question."

   
# Step 1 -> Find which financial item/ratio the user is asking about
# and identify which years are mentioned in the question.
    kind, key = find_metric(q)

    # Create an empty list to store the years mentioned by the user.
    asked_years = []

    # Check each available year to see if it appears in the question.
    for y in years:
        if y in q:
            # If the year is found, add it to our list.
            asked_years.append(y)

    # Step 2 -> If no financial item or ratio is recognised,
    # provide the user with available years or a help message.
    if key is None:
        # If the user is asking about years, display all available years.
        if "year" in q:
            return "Available years: " + ", ".join(years)

        # Otherwise, guide the user by showing examples of supported questions.
        return "Ask about revenue, profit, assets, equity, cash flow, or ratios. Years: " + ", ".join(years)

    # Check whether the user is asking about a financial ratio or statement item.
    if kind == "ratio":
        # If it is a ratio, retrieve its values from the ratios dictionary.
        vals = ratios[key]
    else:
        # Otherwise, retrieve its values from the financial statement data.
        vals = data[key]

    # Convert the technical key into a readable name.
    # For example, "total_assets" becomes "Total Assets".
    name = key.replace("_", " ").title()

    # Step 3 -> Check whether the user wants to compare two different years.
    # If two or more years are mentioned, compare the first two years.
    if len(asked_years) >= 2:
        return compare_years(name, vals, asked_years[0], asked_years[1])

    # If the user uses a comparison word such as "compare", "increase",
    # or "decrease", compare the earliest and latest available years.
    for word in COMPARE_WORDS:
        if word in q and len(years) >= 2:
            return compare_years(name, vals, years[0], years[-1])

    # Step 4 -> If the user mentions only one year,
    # display the value for that particular year.
    if len(asked_years) == 1:
        y = asked_years[0]

        # Check whether the requested value is missing from the dataset.
        if vals[y] is None:
            return name + " (" + y + ") is missing."

        # If the value exists, display the financial item and its value.
        return name + " (" + y + "): " + str(vals[y])

    # Step 5 -> Check whether the user entered a year
    # that does not exist in the uploaded CSV files.
    for word in q.replace("?", "").replace(",", "").split():

        # Identify four-digit numbers that look like years
        # but are not included in the available years.
        if word.isdigit() and len(word) == 4 and word not in years:
            return "Year " + word + " not found. Available years: " + ", ".join(years)

    # Step 6 -> If the user did not specify a year or request a comparison,
    # display the financial item's values for all available years.
    parts = []

    # Go through every available year and retrieve its corresponding value.
    for y in years:
        parts.append(y + ": " + str(vals[y]))

    # Combine all the years and values into one readable response.
    return name + " -> " + ", ".join(parts)
