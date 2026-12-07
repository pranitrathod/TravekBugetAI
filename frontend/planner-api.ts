export interface Trip {
  destination: string;
  nights: number;
  people: number;
  budget: number;
}
export interface Quote {
  costs: Record<string, number>;
  total: number;
}
export interface Saving {
  change: string;
  total: number;
  saving: number;
  withinBudget: boolean;
}

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
export const formatMoney = (value: number) => currency.format(value);

async function request(path: string, trip?: Trip) {
  const response = await fetch("/api/" + path, {
    method: trip ? "POST" : "GET",
    headers: trip ? { "Content-Type": "application/json" } : {},
    body: trip ? JSON.stringify(trip) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new Error(
      problem.detail ||
        "The planner could not finish your request. Please retry.",
    );
  }
  return response;
}

export async function estimate(trip: Trip): Promise<Quote> {
  return (await request("estimate", trip)).json();
}

export async function scenarios(trip: Trip): Promise<Saving[]> {
  const { key } = await (await request("analyses", trip)).json();
  for (let attempt = 0; attempt < 10; attempt++) {
    const response = await request("analyses/" + encodeURIComponent(key));
    if (response.status === 200) return response.json();
    await new Promise((resolve) => setTimeout(resolve, 600 + attempt * 100));
  }
  throw new Error(
    "Scenario analysis is taking longer than expected. Recalculate to retry.",
  );
}

export async function matchDestination(
  text: string,
): Promise<{ destination: string | null; terms: string[] }> {
  const response = await fetch("/api/match", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw new Error(
      "Destination matching is unavailable. You can still choose a destination.",
    );
  return response.json();
}
