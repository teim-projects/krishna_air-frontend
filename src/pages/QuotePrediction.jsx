
import { useEffect, useState } from "react";

export default function QuotePrediction() {
  const [customers, setCustomers] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [quotationId, setQuotationId] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [loadingQuotations, setLoadingQuotations] = useState(false);
  const [predicting, setPredicting] = useState(false);

  const baseURL = (
    import.meta.env.VITE_BASE_API_URL || "http://localhost:8000"
  ).replace(/\/$/, "");

  function getHeaders() {
    const token = localStorage.getItem("access");

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async function readResponse(response) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error("Session expired. Please sign in again.");
      }

      throw new Error(
        data.error || `Request failed (${response.status}).`
      );
    }

    return data;
  }

  useEffect(() => {
    async function loadCustomers() {
      setLoadingCustomers(true);
      setError("");

      try {
        const response = await fetch(
          `${baseURL}/dashboard/quote-conversion-prediction/`,
          { headers: getHeaders() }
        );

        const data = await readResponse(response);
        setCustomers(data.customers || []);
      } catch (err) {
        setError(err.message || "Could not load customers.");
      } finally {
        setLoadingCustomers(false);
      }
    }

    loadCustomers();
  }, []);

  useEffect(() => {
    if (!customerId) {
      setQuotations([]);
      setQuotationId("");
      setResult(null);
      return;
    }

    async function loadQuotations() {
      setLoadingQuotations(true);
      setError("");
      setQuotations([]);
      setQuotationId("");
      setResult(null);

      try {
        const response = await fetch(
          `${baseURL}/dashboard/quote-conversion-prediction/?customer_id=${encodeURIComponent(customerId)}`,
          { headers: getHeaders() }
        );

        const data = await readResponse(response);
        setQuotations(data.quotations || []);
      } catch (err) {
        setError(err.message || "Could not load quotations.");
      } finally {
        setLoadingQuotations(false);
      }
    }

    loadQuotations();
  }, [customerId]);

  async function handlePredict(event) {
    event.preventDefault();
    setError("");
    setResult(null);

    if (!customerId || !quotationId) {
      setError("Please select both a customer and a quotation.");
      return;
    }

    setPredicting(true);

    try {
      const response = await fetch(
        `${baseURL}/dashboard/quote-conversion-prediction/`,
        {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify({ quotation_id: quotationId }),
        }
      );

      const data = await readResponse(response);
      setResult(data);
    } catch (err) {
      setError(err.message || "Could not generate the prediction.");
    } finally {
      setPredicting(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100";

  const probability = Number(result?.quote_conversion_probability);
  const percentage = Number.isFinite(probability)
    ? Math.min(100, Math.max(0, probability * 100))
    : 0;

  return (
    <div className="min-h-full bg-slate-50 px-4 py-6 md:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Customer-Wise Quote Conversion Prediction
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Select a customer and one of their quotations to estimate
            conversion probability.
          </p>
        </div>

        <form
          onSubmit={handlePredict}
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-800">
              Customer and Quotation Details
            </h2>
          </div>

          <div className="grid gap-5 p-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="customer"
                className="text-sm font-medium text-slate-700"
              >
                Select Customer
              </label>
              <select
                id="customer"
                value={customerId}
                onChange={(event) => {
                  setCustomerId(event.target.value);
                  setError("");
                }}
                className={inputClass}
                disabled={loadingCustomers}
                required
              >
                <option value="">
                  {loadingCustomers
                    ? "Loading customers..."
                    : "Choose a customer"}
                </option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>
              {!loadingCustomers && customers.length === 0 && (
                <p className="mt-2 text-xs text-slate-500">
                  No customers with quotations were found.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="quotation"
                className="text-sm font-medium text-slate-700"
              >
                Select Quotation
              </label>
              <select
                id="quotation"
                value={quotationId}
                onChange={(event) => {
                  setQuotationId(event.target.value);
                  setResult(null);
                  setError("");
                }}
                className={inputClass}
                disabled={!customerId || loadingQuotations}
                required
              >
                <option value="">
                  {!customerId
                    ? "Select a customer first"
                    : loadingQuotations
                    ? "Loading quotations..."
                    : "Choose a quotation"}
                </option>
                {quotations.map((quotation) => (
                  <option key={quotation.id} value={quotation.id}>
                    {quotation.quotation_no} — {quotation.subject}
                  </option>
                ))}
              </select>
              {customerId &&
                !loadingQuotations &&
                quotations.length === 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    No quotations found for this customer.
                  </p>
                )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mx-5 mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Quotation details will be retrieved from the CRM.
            </p>
            <button
              type="submit"
              disabled={
                predicting ||
                loadingCustomers ||
                loadingQuotations ||
                !customerId ||
                !quotationId
              }
              className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {predicting ? "Predicting..." : "Predict Conversion"}
            </button>
          </div>
        </form>

        {result && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="font-semibold text-slate-800">
                Prediction Results
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Customer: {result.customer?.name}
              </p>
              <p className="text-sm text-slate-500">
                Quotation: {result.quotation?.quotation_no}
              </p>
            </div>

            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-5">
                <p className="text-sm font-medium text-slate-600">
                  Demonstration Conversion Probability
                </p>
                <p className="mt-3 text-3xl font-bold text-blue-700">
                  {percentage.toFixed(2)}%
                </p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-blue-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm font-medium text-slate-600">
                  Quote Priority
                </p>
                <p className="mt-3 text-2xl font-bold text-slate-800">
                  {result.priority}
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Algorithm: {result.model}
                </p>
              </div>
            </div>

            <div className="border-t border-amber-100 bg-amber-50 px-5 py-4">
              <p className="text-sm leading-6 text-amber-900">
                <strong>Demo limitation:</strong>{" "}
                {result.warning ||
                  "This model uses synthetic training data and has not been validated against actual CRM conversion outcomes."}
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
