import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

# Names of all 11 ratios shown in the table
RATIO_NAMES = {
    "gross_profit_margin": "Gross Profit Margin (%)",
    "operating_profit_margin": "Operating Profit Margin (%)",
    "net_profit_margin": "Net Profit Margin (%)",
    "roa": "Return on Assets (%)",
    "roe": "Return on Equity (%)",
    "current_ratio": "Current Ratio (times)",
    "quick_ratio": "Quick Ratio (times)",
    "cash_ratio": "Cash Ratio (times)",
    "debt_to_equity": "Debt-to-Equity (times)",
    "debt_ratio": "Debt Ratio (%)",
    "equity_ratio": "Equity Ratio (%)",
}


# Function 1 (div) -> Safely divides a by b using NumPy.
# Returns None if a value is missing or if dividing by zero.
def div(a, b, pct=False):
    if a is None or b is None or b == 0:
        return None
    ans = float(np.divide(a, b))
    if pct:
        ans = ans * 100
    return round(ans, 2)


# Function 2 (pct_change) -> Finds percentage change from old year to new year.
def pct_change(old, new):
    if old is None or new is None or old == 0:
        return None
    return round(((new - old) / abs(old)) * 100, 2)


# Function 3 (make_table) -> Turns chosen keys into a neat Pandas DataFrame for all years.
def make_table(source, keys, years, first_col):
    rows = []
    for k in keys:
        row = {first_col: k.replace("_", " ").title()}
        for y in years:
            row[y] = source[k][y]
        rows.append(row)
    return pd.DataFrame(rows)


# Function 4 (get_ratios) -> Calculates all 11 financial ratios for every available year.
def get_ratios(data, years):
    ratios = {}
    for name in RATIO_NAMES:
        ratios[name] = {}

    for y in years:
        rev = data["revenue"][y]
        gp = data["gross_profit"][y]
        op = data["operating_profit"][y]
        pat = data["profit_after_tax"][y]
        assets = data["total_assets"][y]
        liab = data["total_liabilities"][y]
        eq = data["total_equity"][y]
        ca = data["current_assets"][y]
        inv = data["inventory"][y]
        cash = data["cash_and_equivalents"][y]
        cl = data["current_liabilities"][y]

        # Profitability ratios
        ratios["gross_profit_margin"][y] = div(gp, rev, True)
        ratios["operating_profit_margin"][y] = div(op, rev, True)
        ratios["net_profit_margin"][y] = div(pat, rev, True)
        ratios["roa"][y] = div(pat, assets, True)
        ratios["roe"][y] = div(pat, eq, True)

        # Liquidity ratios
        ratios["current_ratio"][y] = div(ca, cl)
        if ca is not None and inv is not None:
            ratios["quick_ratio"][y] = div(ca - inv, cl)
        else:
            ratios["quick_ratio"][y] = None
        ratios["cash_ratio"][y] = div(cash, cl)

        # Leverage ratios
        ratios["debt_to_equity"][y] = div(liab, eq)
        ratios["debt_ratio"][y] = div(liab, assets, True)
        ratios["equity_ratio"][y] = div(eq, assets, True)

    return ratios


# Function 5 (tell_change) -> Prints one easy sentence comparing the first year to the last year.
def tell_change(name, values, years, unit):
    if len(years) < 2:
        print("- " + name + ": need at least 2 years to compare.")
        return
    y1 = years[0]
    y2 = years[-1]
    v1 = values[y1]
    v2 = values[y2]
    if v1 is None or v2 is None:
        print("- " + name + ": missing data.")
    elif v2 > v1:
        print("- " + name + " went UP from " + str(v1) + unit + " (" + y1 + ") to " + str(v2) + unit + " (" + y2 + ").")
    elif v2 < v1:
        print("- " + name + " went DOWN from " + str(v1) + unit + " (" + y1 + ") to " + str(v2) + unit + " (" + y2 + ").")
    else:
        print("- " + name + " stayed at " + str(v2) + unit + ".")


# Function 6 (draw_chart) -> Draws and saves one grouped bar chart showing ALL available years.
def draw_chart(title, labels, source, keys, years, ylabel, filename):
    if len(years) == 0:
        return

    # Skip chart if every number is missing
    found = False
    for k in keys:
        for y in years:
            if source[k][y] is not None:
                found = True
    if not found:
        print("Skipped chart (no data):", filename)
        return

    x = np.arange(len(labels))
    w = 0.8 / len(years)

    plt.figure(figsize=(8, 4.5))
    for i in range(len(years)):
        y = years[i]
        vals = []
        for k in keys:
            if source[k][y] is None:
                vals.append(0)
            else:
                vals.append(source[k][y])
        # Shift each year's bars side-by-side
        pos = x + (i - (len(years) - 1) / 2) * w
        plt.bar(pos, vals, w, label=y)

    plt.title(title)
    plt.ylabel(ylabel)
    plt.xticks(x, labels)
    plt.axhline(0, color="black", linewidth=0.8)
    plt.legend()
    plt.tight_layout()
    plt.savefig(filename)
    plt.show()
    plt.close()


# Function 7 (show_dashboard) -> Prints all tables and notes, then makes all 6 charts.
def show_dashboard(data, years):
    # Part 1 -> Full summary table
    print("\n=== SUMMARY TABLE ===")
    print(make_table(data, list(data.keys()), years, "Item").to_string(index=False))

    # Part 2 -> Overview with year-to-year % change
    print("\n=== OVERVIEW & YEAR-TO-YEAR CHANGE ===")
    ov_keys = ["revenue", "gross_profit", "operating_profit", "profit_after_tax", "total_assets", "total_liabilities", "total_equity"]
    ov_rows = []
    for k in ov_keys:
        row = {"Item": k.replace("_", " ").title()}
        for i in range(len(years)):
            y = years[i]
            row[y] = data[k][y]
            if i > 0:
                p = years[i - 1]
                row[p + "->" + y + " %"] = pct_change(data[k][p], data[k][y])
        ov_rows.append(row)
    print(pd.DataFrame(ov_rows).to_string(index=False))

    # Part 3 -> All 11 financial ratios
    ratios = get_ratios(data, years)
    print("\n=== FINANCIAL RATIOS ===")
    r_rows = []
    for k in RATIO_NAMES:
        row = {"Ratio": RATIO_NAMES[k]}
        for y in years:
            row[y] = ratios[k][y]
        r_rows.append(row)
    print(pd.DataFrame(r_rows).to_string(index=False))

    # Part 4 -> Cash flow table and latest year check
    print("\n=== CASH FLOW ===")
    cf_keys = ["operating_cash_flow", "investing_cash_flow", "financing_cash_flow", "net_change_in_cash"]
    print(make_table(data, cf_keys, years, "Item").to_string(index=False))
    if len(years) > 0:
        last = years[-1]
        ocf = data["operating_cash_flow"][last]
        if ocf is None:
            print("- Operating cash flow for " + last + " is missing.")
        elif ocf > 0:
            print("- Operating cash flow in " + last + " is positive (business made cash).")
        else:
            print("- Operating cash flow in " + last + " is negative or zero.")

    # Part 5 -> Simple interpretations
    print("\n=== NOTES ===")
    tell_change("Gross profit margin", ratios["gross_profit_margin"], years, "%")
    tell_change("Current ratio", ratios["current_ratio"], years, " times")
    tell_change("Debt-to-equity", ratios["debt_to_equity"], years, " times")

    # Part 6 -> Save and show all 6 Matplotlib bar charts
    draw_chart("Revenue", ["Revenue"], data, ["revenue"], years, "Amount", "revenue_comparison.png")
    draw_chart("Profit After Tax", ["Profit After Tax"], data, ["profit_after_tax"], years, "Amount", "profit_comparison.png")
    draw_chart("Profitability Ratios (%)", ["Gross", "Op", "Net", "ROA", "ROE"], ratios, ["gross_profit_margin", "operating_profit_margin", "net_profit_margin", "roa", "roe"], years, "%", "profitability_ratios.png")
    draw_chart("Liquidity Ratios", ["Current", "Quick", "Cash"], ratios, ["current_ratio", "quick_ratio", "cash_ratio"], years, "Times", "liquidity_ratios.png")
    draw_chart("Balance Sheet", ["Assets", "Liabilities", "Equity"], data, ["total_assets", "total_liabilities", "total_equity"], years, "Amount", "balance_sheet_comparison.png")
    draw_chart("Cash Flow", ["Operating", "Investing", "Financing", "Net Cash"], data, cf_keys, years, "Amount", "cash_flow_comparison.png")

    return ratios
