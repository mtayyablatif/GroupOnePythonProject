import extraction
import dashboard
import chatbot


# Function 1 (fill_missing) -> Lets the user type in missing numbers (or press Enter to skip).
def fill_missing(data, years):
    print("\n--- Fill Missing Values (Enter to skip) ---")
    for key in data:
        for y in years:
            if data[key][y] is None:
                ans = input(key.replace("_", " ").title() + " (" + y + "): ").strip()
                if ans != "":
                    num = extraction.to_number(ans)
                    if num == "bad":
                        print("  Invalid number, skipped.")
                    else:
                        data[key][y] = num
    return data


# Function 2 (main) -> Runs the whole app step by step from start to finish.
def main():
    print("=== Financial Statement Analysis Dashboard ===")

    # Step 1 -> Ask user for the 3 CSV file paths
    inc = input("Income Statement CSV path: ").strip()
    bal = input("Balance Sheet CSV path: ").strip()
    cf = input("Cash Flow CSV path: ").strip()

    # Step 2 -> Read the CSV files and find all years automatically
    data, years, warnings, df = extraction.extract_all(inc, bal, cf)

    if len(years) == 0:
        print("Error: No valid year columns found.")
        for w in warnings:
            print("-", w)
        return

    # Step 3 -> Show detected years and any warnings
    print("\nYears found:", ", ".join(years))
    for w in warnings:
        print("Warning:", w)

    # Step 4 -> Ask if user wants to type missing values
    if input("\nFill missing values manually? (yes/no): ").strip().lower() == "yes":
        data = fill_missing(data, years)

    # Step 5 -> Show tables, ratios, notes, and save/display 6 charts
    ratios = dashboard.show_dashboard(data, years)

    # Step 6 -> Start the chatbot loop until user types "exit"
    print("\n=== CHATBOT (type 'exit' to quit) ===")
    while True:
        q = input("\nYou: ").strip()
        if q.lower() == "exit":
            print("Goodbye!")
            break
        print("Bot:", chatbot.reply(q, data, ratios, years))


# Start the program
main()
