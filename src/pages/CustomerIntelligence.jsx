import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  IndianRupee,
  FileText,
  UserCheck,
  RefreshCw,
  Search,
  Settings,
  TrendingUp,
  AlertTriangle,
  CalendarDays,
  Save,
  X,
  Activity,
} from "lucide-react";

const BASE_API =
  import.meta.env.VITE_BASE_API_URL ?? "http://127.0.0.1:8000";

const API = {
  overview: `${BASE_API}/dashboard/customer-intelligence/overview/`,
  customers: `${BASE_API}/dashboard/customer-intelligence/customers/`,
  settings: `${BASE_API}/dashboard/customer-intelligence/settings/`,
};

const getToken = () =>
  localStorage.getItem("access") ||
  localStorage.getItem("access_token") ||
  localStorage.getItem("token") ||
  localStorage.getItem("authToken") ||
  "";

const request = async (url, options = {}) => {
  const token = getToken();

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(
      `${response.status} ${response.statusText}${message ? ` — ${message}` : ""}`
    );
  }

  return response.json();
};

const currency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const number = (value) =>
  Number(value || 0).toLocaleString("en-IN");

function KpiCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 font-medium">{title}</p>
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon size={20} />
        </div>
      </div>

      <h2 className="text-2xl font-bold text-slate-800 mt-3">
        {value}
      </h2>

      <p className="text-xs text-slate-500 mt-2">{subtitle}</p>
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <h3 className="text-base font-semibold text-slate-800">
      {children}
    </h3>
  );
}

function ProgressRow({ label, count, total, color }) {
  const percentage = total
    ? Math.min((count / total) * 100, 100)
    : 0;

  return (
    <div className="mb-5">
      <div className="flex justify-between text-sm mb-2">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-800">
          {number(count)}
        </span>
      </div>

      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function RiskBadge({ risk }) {
  const styles = {
    Low: "bg-green-100 text-green-700",
    Medium: "bg-amber-100 text-amber-700",
    High: "bg-red-100 text-red-700",
    "No purchase": "bg-slate-100 text-slate-600",
    "Insufficient History": "bg-slate-100 text-slate-700",
  };

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
        styles[risk] || styles["No purchase"]
      }`}
    >
      {risk || "-"}
    </span>
  );
}

function SegmentBadge({ segment }) {
  const styles = {
    "Repeat customer": "bg-blue-100 text-blue-700",
    "One-time customer": "bg-purple-100 text-purple-700",
    "No purchase": "bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
        styles[segment] || styles["No purchase"]
      }`}
    >
      {segment || "-"}
    </span>
  );
}

function ValueBandBadge({ band }) {
  const styles = {
    "High Value": "bg-green-100 text-green-700",
    "Medium Value": "bg-blue-100 text-blue-700",
    "Low Value": "bg-amber-100 text-amber-700",
    "Not Calculated": "bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
        styles[band] || styles["Not Calculated"]
      }`}
    >
      {band || "Not Calculated"}
    </span>
  );
}

export default function CustomerIntelligence() {
  const [overview, setOverview] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState({
    gross_margin_percentage: "",
    expected_relationship_duration: "",
  });

  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState("");
  const [risk, setRisk] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [success, setSuccess] = useState("");

  const loadOverview = useCallback(async () => {
    const data = await request(API.overview);
    setOverview(data);
  }, []);

  const loadCustomers = useCallback(async () => {
    const params = new URLSearchParams();

    if (search.trim()) params.set("search", search.trim());
    if (segment) params.set("segment", segment);
    if (risk) params.set("churn_risk", risk);

    const query = params.toString();
    const url = query ? `${API.customers}?${query}` : API.customers;

    const data = await request(url);
    setCustomers(data.results || []);
  }, [search, segment, risk]);

  const loadSettings = useCallback(async () => {
    const data = await request(API.settings);

    setSettings({
      gross_margin_percentage:
        data.gross_margin_percentage ?? "",
      expected_relationship_duration:
        data.expected_relationship_duration ?? "",
    });
  }, []);

  const loadDashboard = useCallback(async () => {
    setError("");

    try {
      await Promise.all([
        loadOverview(),
        loadCustomers(),
        loadSettings(),
      ]);
    } catch (err) {
      setError(err.message || "Unable to load Customer Intelligence data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadOverview, loadCustomers, loadSettings]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const handleSettingsSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSuccess("");
    setError("");

    const margin = settings.gross_margin_percentage;
    const duration = settings.expected_relationship_duration;

    if (margin === "" || duration === "") {
      setError("Please enter both gross margin and relationship duration.");
      setSaving(false);
      return;
    }

    const marginNumber = Number(margin);
    const durationNumber = Number(duration);

    if (
      !Number.isFinite(marginNumber) ||
      marginNumber < 0 ||
      marginNumber > 100
    ) {
      setError("Gross margin must be between 0 and 100.");
      setSaving(false);
      return;
    }

    if (
      !Number.isFinite(durationNumber) ||
      durationNumber < 0.1 ||
      durationNumber > 100
    ) {
      setError("Relationship duration must be between 0.1 and 100 years.");
      setSaving(false);
      return;
    }

    try {
      await request(API.settings, {
        method: "PATCH",
        body: JSON.stringify({
          gross_margin_percentage: marginNumber,
          expected_relationship_duration: durationNumber,
        }),
      });

      setSuccess("Customer Intelligence settings saved successfully.");
      setSettingsOpen(false);

      await Promise.all([loadOverview(), loadCustomers(), loadSettings()]);
    } catch (err) {
      setError(err.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <RefreshCw className="animate-spin text-blue-600 mr-3" />
        <span className="text-slate-600">
          Loading Customer Intelligence...
        </span>
      </div>
    );
  }

  const segments = overview?.segments || {};
  const risks = overview?.churn_risk || {};
  const valueBands = overview?.value_bands || {};
  const totalCustomers = overview?.total_customers || 0;

  const configuration = overview?.configuration || {};

  const clvConfigured =
    configuration.gross_margin_percentage !== null &&
    configuration.gross_margin_percentage !== undefined &&
    configuration.expected_relationship_duration !== null &&
    configuration.expected_relationship_duration !== undefined;

  const churnModel = overview?.churn_model || {};
  const churnModelReady = Boolean(churnModel.model_ready);

  const atRiskCustomers = churnModelReady
    ? customers.filter(
        (customer) =>
          customer.churn_risk === "Medium" ||
          customer.churn_risk === "High"
      )
    : [];

  const monthlyRevenue = overview?.monthly_revenue || [];

  const maxMonthlyRevenue = Math.max(
    ...monthlyRevenue.map((item) => Number(item.revenue || 0)),
    0
  );

  const totalPeriodRevenue = monthlyRevenue.reduce(
    (sum, item) => sum + Number(item.revenue || 0),
    0
  );

  const totalPeriodInvoices = monthlyRevenue.reduce(
    (sum, item) => sum + Number(item.invoice_count || 0),
    0
  );

  const averageMonthlyRevenue =
    monthlyRevenue.length > 0
      ? totalPeriodRevenue / monthlyRevenue.length
      : 0;

  const highestRevenueMonth = monthlyRevenue.reduce(
    (highest, item) =>
      Number(item.revenue || 0) > Number(highest?.revenue || 0)
        ? item
        : highest,
    null
  );

  const purchasingCustomers = Number(
    overview?.customers_with_invoices || 0
  );

  const averageInvoicesPerPurchasingCustomer =
    purchasingCustomers > 0
      ? Number(overview?.total_invoices || 0) / purchasingCustomers
      : 0;

  return (
    <div className="p-4 md:p-6 bg-slate-50 min-h-screen space-y-6">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Customer Intelligence
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Customer segmentation, lifetime value and retention insights
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-100"
          >
            <Settings size={17} />
            Configure CLV
          </button>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* ALERTS */}
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">
          {success}
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Total Customers"
          value={number(totalCustomers)}
          subtitle="Registered CRM customers"
          icon={Users}
          color="bg-blue-50 text-blue-600"
        />

        <KpiCard
          title="Customers with Purchases"
          value={number(overview?.customers_with_invoices)}
          subtitle="Customers with invoice history"
          icon={UserCheck}
          color="bg-green-50 text-green-600"
        />

        <KpiCard
          title="Total Revenue"
          value={currency(overview?.total_revenue)}
          subtitle="Based on invoice taxable value"
          icon={IndianRupee}
          color="bg-purple-50 text-purple-600"
        />

        <KpiCard
          title="Total Invoices"
          value={number(overview?.total_invoices)}
          subtitle={`Average invoice: ${currency(overview?.average_invoice_value)}`}
          icon={FileText}
          color="bg-amber-50 text-amber-600"
        />
      </div>

      {/* CLV CONFIGURATION STATUS */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <TrendingUp size={22} />
            </div>

            <div>
              <h3 className="font-semibold text-slate-800">
                Customer Lifetime Value (CLV)
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Calculated using purchase history and configured business assumptions.
              </p>
            </div>
          </div>

          <span
            className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
              clvConfigured
                ? "bg-green-100 text-green-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {clvConfigured ? "Configuration complete" : "Configuration required"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
          <div className="bg-slate-50 p-4 rounded-lg">
            <p className="text-xs text-slate-500">Global Gross Margin</p>
            <p className="text-xl font-bold text-slate-800 mt-1">
              {configuration.gross_margin_percentage == null
                ? "Not configured"
                : `${configuration.gross_margin_percentage}%`}
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-lg">
            <p className="text-xs text-slate-500">
              Expected Relationship Duration
            </p>
            <p className="text-xl font-bold text-slate-800 mt-1">
              {configuration.expected_relationship_duration == null
                ? "Not configured"
                : `${configuration.expected_relationship_duration} years`}
            </p>
          </div>
        </div>

        {!clvConfigured && (
          <p className="text-xs text-amber-700 mt-4">
            Configure both assumptions to calculate CLV for customers with repeat-purchase history.
          </p>
        )}
      </div>

      {/* CUSTOMER VALUE BANDS */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp size={19} className="text-indigo-600" />
          <div>
            <SectionTitle>Customer Value Bands</SectionTitle>
            <p className="text-xs text-slate-500 mt-1">
              Relative customer classification based on calculated CLV
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: "High Value",
              count: valueBands["High Value"] || 0,
              color: "border-green-200 bg-green-50 text-green-700",
            },
            {
              label: "Medium Value",
              count: valueBands["Medium Value"] || 0,
              color: "border-blue-200 bg-blue-50 text-blue-700",
            },
            {
              label: "Low Value",
              count: valueBands["Low Value"] || 0,
              color: "border-amber-200 bg-amber-50 text-amber-700",
            },
            {
              label: "Not Calculated",
              count: valueBands["Not Calculated"] ?? totalCustomers,
              color: "border-slate-200 bg-slate-50 text-slate-600",
            },
          ].map((band) => (
            <div
              key={band.label}
              className={`border rounded-lg p-4 ${band.color}`}
            >
              <p className="text-sm font-medium">{band.label}</p>
              <p className="text-2xl font-bold mt-2">
                {number(band.count)}
              </p>
              <p className="text-xs mt-1">Customers</p>
            </div>
          ))}
        </div>
      </div>

      {/* REVENUE ANALYTICS AND PURCHASE BEHAVIOUR */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap justify-between items-start gap-3 mb-5">
            <div>
              <SectionTitle>Monthly Revenue Trend</SectionTitle>
              <p className="text-xs text-slate-500 mt-1">
                Actual invoice taxable value for the latest 12 months
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs text-slate-500">12-month revenue</p>
              <p className="text-lg font-bold text-slate-800">
                {currency(totalPeriodRevenue)}
              </p>
            </div>
          </div>

          {monthlyRevenue.length > 0 ? (
            <>
              <div className="flex items-end gap-2 h-52 border-b border-slate-200 pb-2">
                {monthlyRevenue.map((item, index) => {
                  const revenue = Number(item.revenue || 0);

                  const height =
                    maxMonthlyRevenue > 0
                      ? Math.max(
                          (revenue / maxMonthlyRevenue) * 100,
                          revenue > 0 ? 4 : 0
                        )
                      : 0;

                  return (
                    <div
                      key={`${item.month}-${index}`}
                      className="flex-1 h-full flex flex-col justify-end items-center min-w-0 group"
                      title={`${item.month}: ${currency(revenue)} | ${item.invoice_count || 0} invoices`}
                    >
                      <div className="w-full flex justify-center items-end h-full">
                        <div
                          className="w-full max-w-10 bg-blue-500 hover:bg-blue-600 rounded-t-md transition-colors"
                          style={{
                            height: `${height}%`,
                            minHeight: revenue > 0 ? "3px" : "0",
                          }}
                        />
                      </div>

                      <span className="text-[10px] text-slate-500 mt-2 whitespace-nowrap">
                        {String(item.month || "").split(" ")[0]}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap justify-between gap-3 mt-4 text-xs text-slate-500">
                <span>
                  Average monthly revenue:{" "}
                  <strong className="text-slate-700">
                    {currency(averageMonthlyRevenue)}
                  </strong>
                </span>
                <span>
                  Invoices in period:{" "}
                  <strong className="text-slate-700">
                    {number(totalPeriodInvoices)}
                  </strong>
                </span>
              </div>
            </>
          ) : (
            <div className="text-center py-12 bg-slate-50 rounded-lg text-sm text-slate-500">
              No monthly revenue data is available.
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <SectionTitle>Purchase Behaviour Insights</SectionTitle>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            Summary based on available customer invoice history
          </p>

          <div className="space-y-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-xs text-blue-700">Repeat Customers</p>
              <p className="text-2xl font-bold text-blue-800 mt-1">
                {number(segments["Repeat customer"] || 0)}
              </p>
            </div>

            <div className="bg-purple-50 rounded-lg p-4">
              <p className="text-xs text-purple-700">One-time Customers</p>
              <p className="text-2xl font-bold text-purple-800 mt-1">
                {number(segments["One-time customer"] || 0)}
              </p>
            </div>

            <div className="bg-slate-50 rounded-lg p-4">
              <p className="text-xs text-slate-600">
                Average Invoices per Purchasing Customer
              </p>
              <p className="text-2xl font-bold text-slate-800 mt-1">
                {averageInvoicesPerPurchasingCustomer.toFixed(2)}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">Highest revenue month</p>
              <p className="font-semibold text-slate-800 mt-1">
                {highestRevenueMonth?.month || "No data"}
              </p>
              <p className="text-sm text-slate-600">
                {highestRevenueMonth
                  ? currency(highestRevenueMonth.revenue)
                  : "No revenue recorded"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CUSTOMER SEGMENTATION AND CHURN ANALYSIS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* CUSTOMER SEGMENTATION */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-6">
            <Activity size={19} className="text-blue-600" />
            <SectionTitle>Customer Segmentation</SectionTitle>
          </div>

          <ProgressRow
            label="Repeat Customers"
            count={segments["Repeat customer"] || 0}
            total={totalCustomers}
            color="bg-blue-500"
          />

          <ProgressRow
            label="One-time Customers"
            count={segments["One-time customer"] || 0}
            total={totalCustomers}
            color="bg-purple-500"
          />

          <ProgressRow
            label="No Purchase"
            count={segments["No purchase"] || 0}
            total={totalCustomers}
            color="bg-slate-400"
          />
        </div>

        {/* CHURN ANALYSIS */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-6">
            <AlertTriangle size={19} className="text-amber-600" />
            <SectionTitle>Churn Analysis</SectionTitle>
          </div>

          {churnModelReady ? (
            <>
              <ProgressRow
                label="Low Risk"
                count={risks.Low || 0}
                total={totalCustomers}
                color="bg-green-500"
              />

              <ProgressRow
                label="Medium Risk"
                count={risks.Medium || 0}
                total={totalCustomers}
                color="bg-amber-500"
              />

              <ProgressRow
                label="High Risk"
                count={risks.High || 0}
                total={totalCustomers}
                color="bg-red-500"
              />

              <p className="text-xs text-slate-500 mt-2">
                Risk categories are based on the trained Logistic Regression model.
              </p>
            </>
          ) : (
            <div className="rounded-lg bg-slate-50 border border-slate-100 p-4">
              <p className="text-sm font-semibold text-slate-700 mb-2">
                Customer Churn Analysis
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                Purchase history is available for customer analysis. Predictive
                churn risk levels and probabilities will be displayed after the
                model is trained and validated with genuine churn outcomes.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ML AT-RISK CUSTOMERS */}
      {churnModelReady && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <AlertTriangle size={19} className="text-amber-600" />
                <SectionTitle>ML-Predicted At-Risk Customers</SectionTitle>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Customers classified as Medium or High risk by the trained model
              </p>
            </div>

            <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-sm font-semibold">
              {atRiskCustomers.length} Customers
            </span>
          </div>

          {atRiskCustomers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Revenue</th>
                    <th className="px-4 py-3">Churn Probability</th>
                    <th className="px-4 py-3">Risk</th>
                    <th className="px-4 py-3">Reason / Feature Contribution</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {atRiskCustomers.map((customer) => (
                    <tr key={customer.customer_id}>
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {customer.customer_name}
                      </td>
                      <td className="px-4 py-3">
                        {currency(customer.total_revenue)}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {customer.churn_probability == null
                          ? "-"
                          : `${(
                              Number(customer.churn_probability) * 100
                            ).toFixed(1)}%`}
                      </td>
                      <td className="px-4 py-3">
                        <RiskBadge risk={customer.churn_risk} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 max-w-xs">
                        {customer.churn_reason_codes?.length
                          ? customer.churn_reason_codes
                              .map((item) =>
                                `${String(item.feature || "Feature").replaceAll(
                                  "_",
                                  " "
                                )} (${
                                  item.direction === "increases_churn_risk"
                                    ? "increases risk"
                                    : "contribution"
                                })`
                              )
                              .join(", ")
                          : customer.churn_reason || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 bg-slate-50 rounded-lg">
              <UserCheck size={28} className="mx-auto text-green-600 mb-2" />
              <p className="font-medium text-slate-700">
                No Medium or High Risk Customers
              </p>
              <p className="text-xs text-slate-500 mt-1">
                The trained model did not classify any currently loaded customers in these risk categories.
              </p>
            </div>
          )}
        </div>
      )}

      {/* CUSTOMER TABLE */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <SectionTitle>Customer Purchase Insights</SectionTitle>
              <p className="text-xs text-slate-500 mt-1">
                Actual customer invoice and purchase behaviour
              </p>
            </div>

            <span className="text-sm text-slate-500">
              {customers.length} records
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-5">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-3 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer..."
                className="w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
              className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="">All Segments</option>
              <option value="Repeat customer">Repeat Customer</option>
              <option value="One-time customer">One-time Customer</option>
              <option value="No purchase">No Purchase</option>
            </select>

            <select
              value={risk}
              onChange={(e) => setRisk(e.target.value)}
              className="px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="">All Churn Risk Levels</option>
              {churnModelReady && (
                <>
                  <option value="Low">Low Risk</option>
                  <option value="Medium">Medium Risk</option>
                  <option value="High">High Risk</option>
                </>
              )}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Invoices</th>
                <th className="px-4 py-3 font-semibold">Revenue</th>
                <th className="px-4 py-3 font-semibold">AOV</th>
                <th className="px-4 py-3 font-semibold">Last Purchase</th>
                <th className="px-4 py-3 font-semibold">Segment</th>
                <th className="px-4 py-3 font-semibold min-w-[190px]">
                  Churn Analysis
                </th>
                <th className="px-4 py-3 font-semibold">CLV</th>
                <th className="px-4 py-3 font-semibold">Value Band</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {customers.map((customer) => (
                <tr
                  key={customer.customer_id}
                  className="hover:bg-slate-50"
                >
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-800">
                      {customer.customer_name || "-"}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {customer.email || customer.contact_number || "-"}
                    </p>
                  </td>

                  <td className="px-4 py-4">
                    {number(customer.invoice_count)}
                  </td>

                  <td className="px-4 py-4 font-medium">
                    {currency(customer.total_revenue)}
                  </td>

                  <td className="px-4 py-4">
                    {currency(customer.average_order_value)}
                  </td>

                  <td className="px-4 py-4">
                    {customer.last_invoice_date || "No purchase"}
                    {customer.days_since_purchase != null && (
                      <p className="text-xs text-slate-400 mt-1">
                        {customer.days_since_purchase} days ago
                      </p>
                    )}
                  </td>

                  <td className="px-4 py-4">
                    <SegmentBadge segment={customer.segment} />
                  </td>

                  <td className="px-4 py-4 min-w-[190px]">
                    {churnModelReady ? (
                      <>
                        <RiskBadge risk={customer.churn_risk} />

                        {customer.churn_probability != null && (
                          <p className="text-xs text-slate-600 mt-2">
                            Probability:{" "}
                            <strong>
                              {(
                                Number(customer.churn_probability) * 100
                              ).toFixed(1)}
                              %
                            </strong>
                          </p>
                        )}

                        {customer.churn_reason_codes?.length > 0 ? (
                          <p className="text-xs text-slate-500 mt-2 max-w-[240px]">
                            {customer.churn_reason_codes
                              .slice(0, 3)
                              .map((item) =>
                                String(item.feature || "Feature").replaceAll(
                                  "_",
                                  " "
                                )
                              )
                              .join(", ")}
                          </p>
                        ) : customer.churn_reason ? (
                          <p className="text-xs text-slate-500 mt-2 max-w-[240px]">
                            {customer.churn_reason}
                          </p>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Not scored yet
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-4 font-semibold text-slate-800">
                    {customer.customer_lifetime_value == null
                      ? "N/A"
                      : currency(customer.customer_lifetime_value)}
                  </td>

                  <td className="px-4 py-4">
                    <ValueBandBadge band={customer.customer_value_band} />
                  </td>
                </tr>
              ))}

              {customers.length === 0 && (
                <tr>
                  <td
                    colSpan="9"
                    className="text-center py-12 text-slate-500"
                  >
                    No customer records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SETTINGS MODAL */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b">
              <div>
                <h2 className="text-lg font-bold text-slate-800">
                  CLV Configuration
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Configure global business assumptions
                </p>
              </div>

              <button
                onClick={() => setSettingsOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSettingsSave} className="p-5 space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Global Gross Margin (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  required
                  value={settings.gross_margin_percentage}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      gross_margin_percentage: e.target.value,
                    }))
                  }
                  placeholder="Example: 30"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 outline-none focus:border-blue-500"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Assumed gross margin applied globally to customers.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Expected Relationship Duration (Years)
                </label>
                <input
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  required
                  value={settings.expected_relationship_duration}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      expected_relationship_duration: e.target.value,
                    }))
                  }
                  placeholder="Example: 5"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2.5 outline-none focus:border-blue-500"
                />
              </div>

              <div className="bg-blue-50 rounded-lg p-3 text-xs text-blue-800">
                CLV = Average Order Value × Annual Purchase Frequency ×
                Relationship Duration × Gross Margin Percentage
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 font-medium disabled:opacity-60"
              >
                <Save size={17} />
                {saving ? "Saving..." : "Save Configuration"}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="text-xs text-slate-400 flex items-center gap-2">
        <CalendarDays size={14} />
        Customer metrics are calculated from available CRM invoice records.
      </div>
    </div>
  );
}