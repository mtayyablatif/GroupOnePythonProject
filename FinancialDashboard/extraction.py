import csv
import pandas as pd

# Simple list of standard names and alternative words found in CSV files
LABELS = {
    "revenue": ["total revenue", "net sales", "revenue", "sales"],
    "cost_of_sales": ["cost of sales", "cost of goods sold", "cogs"],
    "gross_profit": ["gross profit", "gross income"],
    "operating_expenses": ["operating expenses", "admin expenses"],
    "operating_profit": ["operating profit", "operating income", "ebit"],
    "finance_costs": ["finance costs", "finance cost", "interest expense"],
    "profit_before_tax": ["profit before tax", "profit before taxation", "pbt"],
    "tax_expense": ["tax expense", "income tax expense", "income tax"],
    "profit_after_tax": ["profit after tax", "net profit", "net income", "pat"],
    "trade_receivables": ["trade receivables", "accounts receivable", "receivables"],
    "inventory": ["inventories", "inventory", "stock"],
    "current_assets": ["total current assets", "current assets"],
    "non_current_assets": ["total non-current assets", "non-current assets", "fixed assets"],
    "total_assets": ["total assets"],
    "current_liabilities": ["total current liabilities", "current liabilities"],
    "non_current_liabilities": ["total non-current liabilities", "non-current liabilities", "long-term liabilities"],
    "total_liabilities": ["total liabilities"],
    "share_capital": ["share capital", "paid-up capital"],
    "retained_earnings": ["retained earnings", "reserves"],
    "total_equity": ["total equity", "shareholders equity", "stockholders equity"],
    "operating_cash_flow": ["operating cash flow", "cash from operating", "net cash from operating"],
    "investing_cash_flow": ["investing cash flow", "cash from investing", "net cash used in investing"],
    "financing_cash_flow": ["financing cash flow", "cash from financing", "net cash used in financing"],
    "net_change_in_cash": ["net change in cash", "net cash flow", "net increase in cash", "net decrease in cash"],
    "cash_and_equivalents": ["cash and cash equivalents", "cash and bank", "cash"],
}


# Function 1 (to_number) -> Cleans text like "Rs. 1,000" or "(50)" and turns it into a number.
# Returns None if blank, or "bad" if it is invalid text like "abc".
def to_number(text):
    s = str(text).strip()
    if s == "" or s.lower() in ("-", "--", "n/a", "na", "nil"):
        return None

    for w in ["Rs.", "rs.", "Rs", "rs", "PKR", "USD", "$", ",", " "]:
        s = s.replace(w, "")

    neg = False
    if s.startswith("(") and s.endswith(")"):
        neg = True
        s = s[1:-1]
    elif s.startswith("-"):
        neg = True
        s = s[1:]

    try:
        num = float(s)
        if neg:
            num = -num
        return num
    except:
        return "bad"


# Function 2 (find_years) -> Checks the first row (header) of a CSV and finds every 4-digit year column.
# Also works if a header says "FY2024".
def find_years(header):
    cols = {}
    for i in range(len(header)):
        text = header[i].strip().lower().replace("fy", "").strip()
        if text.isdigit() and len(text) == 4:
            cols[text] = i
    return cols


# Function 3 (find_key) -> Matches a CSV row name (like "Net Sales") to our standard key (like "revenue").
def find_key(name):
    text = name.lower().strip()
    for key in LABELS:
        if text in LABELS[key]:
            return key
    for key in LABELS:
        for word in LABELS[key]:
            if word in text:
                return key
    return None


# Function 4 (extract_all) -> Opens all 3 CSV files, detects all years, fills data,
# records warnings (missing, duplicate, bad numbers), and makes a Pandas table.
def extract_all(inc_path, bal_path, cf_path):
    warnings = []
    tables = []
    year_set = set()

    # Step 1 -> Open each CSV file and read rows + year columns
    for path in [inc_path, bal_path, cf_path]:
        if not path.lower().endswith(".csv"):
            warnings.append("Not a CSV file: " + path)
            continue
        try:
            with open(path, "r", encoding="utf-8") as f:
                rows = []
                for r in csv.reader(f):
                    if len(r) > 0 and r[0].strip() != "":
                        rows.append(r)
        except:
            warnings.append("Could not open: " + path)
            continue

        if len(rows) < 2:
            warnings.append("Empty file: " + path)
            continue

        cols = find_years(rows[0])
        if len(cols) == 0:
            warnings.append("No year columns found in: " + path)
            continue

        for y in cols:
            year_set.add(y)
        tables.append((path, rows[1:], cols))

    # Step 2 -> Sort all found years in order (oldest to newest)
    years = sorted(list(year_set))

    # Step 3 -> Make an empty dictionary with None for every item and year
    data = {}
    for key in LABELS:
        data[key] = {}
        for y in years:
            data[key][y] = None

    # Step 4 -> Fill numbers from the CSV rows and skip duplicates
    seen = set()
    for path, rows, cols in tables:
        for row in rows:
            key = find_key(row[0])
            if key is None:
                continue
            if key in seen:
                warnings.append("Duplicate skipped: " + key)
                continue
            seen.add(key)

            for y in cols:
                c = cols[y]
                if c < len(row):
                    val = to_number(row[c])
                    if val == "bad":
                        warnings.append("Bad number for " + key + " (" + y + "): " + row[c])
                    else:
                        data[key][y] = val

    # Step 5 -> Save a warning for any missing value
    for key in data:
        for y in years:
            if data[key][y] is None:
                warnings.append("Missing: " + key + " (" + y + ")")

    # Step 6 -> Put everything into a Pandas DataFrame table
    df_rows = []
    for key in data:
        item = {"Item": key.replace("_", " ").title()}
        for y in years:
            item[y] = data[key][y]
        df_rows.append(item)
    df = pd.DataFrame(df_rows)

    return data, years, warnings, df
