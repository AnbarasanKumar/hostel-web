import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  getMySubscription, getMySubscriptionPaymentHistory, subscribeMyHostel,
  fetchAllPages, getPlans,
} from "@/lib/store";
import { isSubscriptionExpired } from "@/lib/auth";
import { Subscription, SubscriptionPayment, Plan } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Crown, CheckCircle2, Clock, XCircle, Calendar, IndianRupee,
  RotateCw, CheckCircle, Circle, ArrowUpCircle,
} from "lucide-react";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

const formatDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const billingPeriodLabel = (period: string) =>
  period === "Month" ? "Month" : period === "Quarter" ? "3 Months" : period === "Year" ? "Year" : period;

const statusStyle: Record<string, { bg: string; color: string; icon: any }> = {
  "Active": { bg: "#f0fdf4", color: "#22c55e", icon: CheckCircle2 },
  "Expiring Soon": { bg: "#fff7ed", color: "#f97316", icon: Clock },
  "Expired": { bg: "#fee2e2", color: "#ef4444", icon: XCircle },
  "Cancelled": { bg: "#f1f5f9", color: "#64748b", icon: XCircle },
};

export default function AdminSubscriptionPage() {
  const navigate = useNavigate();
  const plansRef = useRef<HTMLDivElement>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [notSubscribed, setNotSubscribed] = useState(false);
  const [history, setHistory] = useState<SubscriptionPayment[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingPlanId, setActingPlanId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setNotSubscribed(false);
    try {
      const [sub, planList] = await Promise.all([
        getMySubscription().catch((e) => {
          if (e?.response?.status === 404 || e?.response?.status === 400) { setNotSubscribed(true); return null; }
          throw e;
        }),
        fetchAllPages<Plan>((pg, size) => getPlans(pg, size), 50),
      ]);
      setSubscription(sub);
      setPlans(planList.filter(p => p.status === "Active"));
      if (sub) {
        setHistory(await getMySubscriptionPaymentHistory());
      }
    } catch {
      toast.error("Failed to load your subscription");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleChoosePlan = async (plan: Plan) => {
    const isRenewal = subscription?.planId === plan.id;
    if (!confirm(
      isRenewal
        ? `Renew "${plan.name}" for another ${billingPeriodLabel(plan.billingPeriod)}? This records a payment of ${formatCurrency(plan.price)}.`
        : `Switch to "${plan.name}" for ${formatCurrency(plan.price)} / ${billingPeriodLabel(plan.billingPeriod)}? Your billing period will reset from today.`
    )) return;

    setActingPlanId(plan.id);
    const wasExpired = isSubscriptionExpired();
    try {
      await subscribeMyHostel({ planId: plan.id, paymentStatus: "Paid" });
      toast.success(isRenewal ? "Subscription renewed" : `Switched to ${plan.name}`);
      if (wasExpired) {
        // Access Restoration: payment succeeded, full access is back —
        // send the Admin straight to the Dashboard instead of reloading
        // this page, which they were only locked into because of the
        // now-resolved expiry.
        navigate("/dashboard", { replace: true });
        return;
      }
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to update subscription");
    } finally {
      setActingPlanId(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-400 text-sm">Loading your subscription...</div>;
  }

  const StatusIcon = subscription ? (statusStyle[subscription.status]?.icon ?? CheckCircle2) : Crown;
  const statusColors = subscription ? (statusStyle[subscription.status] ?? statusStyle["Active"]) : statusStyle["Active"];

  const currentPlanDetails = subscription ? plans.find((p) => p.id === subscription.planId) : undefined;

  const scrollToUpgrade = () =>
    plansRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const handleRenewCurrent = () => {
    if (currentPlanDetails) handleChoosePlan(currentPlanDetails);
    else scrollToUpgrade();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* ── Current plan card ─────────────────────────────────────────── */}
      {notSubscribed || !subscription ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-8 text-center">
          <Crown className="mx-auto mb-3 text-amber-400" size={32} />
          <h2 className="text-lg font-semibold text-slate-900">No active subscription yet</h2>
          <p className="text-sm text-slate-500 mt-1">Choose a plan below to activate your hostel's subscription.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0"
                   style={{ background: subscription.colorHex ? `${subscription.colorHex}1a` : "#f3e8ff" }}>
                <Crown size={22} color={subscription.colorHex || "#8b5cf6"} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{subscription.planName}</h2>
                  <span
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded"
                    style={{ background: statusColors.bg, color: statusColors.color }}
                  >
                    <StatusIcon size={12} /> {subscription.status}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  {formatDate(subscription.startDate)} to {formatDate(subscription.endDate)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-slate-900">{formatCurrency(subscription.amount)}</div>
              <div className="text-xs text-slate-400">/ {billingPeriodLabel(subscription.billingPeriod)}</div>
              <div className={`text-xs font-medium mt-1 ${subscription.paymentStatus === "Paid" ? "text-green-600" : "text-orange-500"}`}>
                Payment: {subscription.paymentStatus}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-5 border-t border-slate-100 flex items-center gap-2 text-sm text-slate-500">
            <Calendar size={14} />
            {subscription.status === "Cancelled" ? (
              <span>This subscription has been cancelled.</span>
            ) : subscription.daysToRenewal >= 0 ? (
              <span>Renews in <b className="text-slate-700">{subscription.daysToRenewal} day(s)</b> — on {formatDate(subscription.nextRenewalDate)}</span>
            ) : (
              <span className="text-red-500 font-medium">Expired on {formatDate(subscription.endDate)} — renew below to restore access</span>
            )}
          </div>

          {currentPlanDetails && currentPlanDetails.features.length > 0 && (
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
              {currentPlanDetails.features.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                  <CheckCircle size={13} className="text-green-500 mt-0.5 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap gap-3">
            <Button
              variant="outline"
              disabled={actingPlanId !== null}
              onClick={handleRenewCurrent}
            >
              <span className="flex items-center gap-1.5"><RotateCw size={14} /> Renew Plan</span>
            </Button>
            <Button
              disabled={actingPlanId !== null}
              onClick={scrollToUpgrade}
            >
              <span className="flex items-center gap-1.5"><ArrowUpCircle size={14} /> Upgrade Plan</span>
            </Button>
          </div>
        </div>
      )}

      {/* ── Available plans ───────────────────────────────────────────── */}
      <div ref={plansRef}>
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Available Plans</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const isCurrent = subscription && subscription.planId === plan.id && subscription.status !== "Cancelled" && subscription.status !== "Expired";
            return (
              <div key={plan.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex flex-col">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-9 w-9 rounded-lg flex items-center justify-center"
                       style={{ background: plan.colorHex ? `${plan.colorHex}1a` : "#eff6ff" }}>
                    <Crown size={16} color={plan.colorHex || "#3b82f6"} />
                  </div>
                  <h4 className="font-semibold text-slate-900">{plan.name}</h4>
                  {isCurrent && (
                    <span className="ml-auto text-[10px] font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded">Current</span>
                  )}
                </div>
                <div className="text-2xl font-bold text-slate-900">{formatCurrency(plan.price)}</div>
                <div className="text-xs text-slate-400 mb-3">/ {billingPeriodLabel(plan.billingPeriod)}</div>
                <ul className="space-y-1.5 mb-4 flex-1">
                  {plan.features.slice(0, 5).map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                      <CheckCircle size={13} className="text-green-500 mt-0.5 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full"
                  variant={isCurrent ? "outline" : "default"}
                  disabled={actingPlanId === plan.id}
                  onClick={() => handleChoosePlan(plan)}
                >
                  {actingPlanId === plan.id ? (
                    "Processing..."
                  ) : isCurrent ? (
                    <span className="flex items-center gap-1.5"><RotateCw size={14} /> Renew</span>
                  ) : (
                    <span className="flex items-center gap-1.5"><Circle size={14} /> Switch to this plan</span>
                  )}
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Payment history ────────────────────────────────────────────── */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <IndianRupee size={14} /> Payment History
          </h3>
          <div className="space-y-2">
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {h.planName}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      ({h.type === "NEW" ? "New" : h.type === "RENEWAL" ? "Renewal" : "Plan Change"})
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">{formatDate(h.periodStart)} → {formatDate(h.periodEnd)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-slate-900">{formatCurrency(h.amount)}</div>
                  <div className={`text-xs font-medium ${h.paymentStatus === "Paid" ? "text-green-600" : "text-orange-500"}`}>
                    {h.paymentStatus}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}