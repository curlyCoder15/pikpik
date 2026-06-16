import Purchases, { 
  PurchasesPackage, 
  CustomerInfo,
  PurchasesOffering,
} from 'react-native-purchases';
import { Platform } from 'react-native';

const IOS_API_KEY = 'appl_AXIctHEXZBeWCJugllKyAWfmKvC';
// Paste the Google Play public SDK key from RevenueCat here (starts with "goog_").
// Until this is set, Android runs as a free build: Pro purchases are disabled
// and the paywall shows a "not available" state instead of crashing.
const ANDROID_API_KEY: string | null = null;
const ENTITLEMENT_ID = 'pro';

// True when RevenueCat is wired up for the current platform.
export const purchasesConfigured =
  Platform.OS === 'ios' || (Platform.OS === 'android' && ANDROID_API_KEY !== null);

// Initialize RevenueCat
export async function initializePurchases(): Promise<void> {
  if (Platform.OS === 'ios') {
    await Purchases.configure({ apiKey: IOS_API_KEY });
  } else if (Platform.OS === 'android' && ANDROID_API_KEY !== null) {
    await Purchases.configure({ apiKey: ANDROID_API_KEY });
  }
}

// Check if user has Pro entitlement.
// 'pro'     - RC confirmed Pro is active
// 'free'    - RC confirmed Pro is NOT active
// 'unknown' - RC couldn't be reached (offline, misconfigured, etc.)
// Callers should treat 'unknown' as "don't change local Pro state" — only
// 'pro' / 'free' should overwrite the cached flag.
export type ProStatus = 'pro' | 'free' | 'unknown';

export async function checkProStatus(): Promise<ProStatus> {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined ? 'pro' : 'free';
  } catch (e) {
    console.log('Error checking pro status:', e);
    return 'unknown';
  }
}

// Reset RevenueCat's anonymous user ID. Used by Settings → Erase All Data so
// that a wipe truly gives the device a fresh RC identity for testing. Pro
// purchases remain on file with Apple — Restore Purchases will pull them back
// onto a new anonymous user ID.
export async function resetRevenueCatUser(): Promise<void> {
  try {
    await Purchases.logOut();
  } catch (e) {
    // logOut throws if there's nothing to log out from. Safe to ignore.
    console.log('Purchases.logOut() noop:', e);
  }
}

// Friendly description of the currently active Pro plan, or null if not Pro.
// Used by Settings to show "Pikpik Pro · Yearly · Renews Mar 12, 2027".
export type ProPlanInfo = {
  productId: string;
  planLabel: 'Weekly' | 'Yearly' | 'Lifetime' | 'Pro';
  expirationDate: Date | null;  // null for lifetime
  willRenew: boolean;
  isSandbox: boolean;
  inTrial: boolean;
};

export async function getCurrentPlanInfo(): Promise<ProPlanInfo | null> {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    const ent = customerInfo.entitlements.active[ENTITLEMENT_ID];
    if (!ent) return null;

    const productId = ent.productIdentifier;
    let planLabel: ProPlanInfo['planLabel'] = 'Pro';
    if (productId.includes('weekly')) planLabel = 'Weekly';
    else if (productId.includes('yearly') || productId.includes('annual')) planLabel = 'Yearly';
    else if (productId.includes('lifetime')) planLabel = 'Lifetime';

    return {
      productId,
      planLabel,
      expirationDate: ent.expirationDate ? new Date(ent.expirationDate) : null,
      willRenew: ent.willRenew,
      isSandbox: ent.isSandbox,
      inTrial: ent.periodType === 'TRIAL',
    };
  } catch (e) {
    console.log('getCurrentPlanInfo error:', e);
    return null;
  }
}

// Get available packages/offerings
export async function getOfferings(): Promise<PurchasesOffering | null> {
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current;
  } catch (e) {
    console.log('Error getting offerings:', e);
    return null;
  }
}

// Diagnostic version — returns a structured report of what RevenueCat is
// actually seeing. Used by the paywall to surface "why are prices blank"
// without needing a Mac + Xcode console attached.
export type OfferingsDiagnostic =
  | { ok: true; offering: PurchasesOffering }
  | { ok: false; reason: string; details: string };

export async function diagnoseOfferings(): Promise<OfferingsDiagnostic> {
  try {
    const offerings = await Purchases.getOfferings();
    if (offerings.current) {
      const pkgCount = offerings.current.availablePackages.length;
      if (pkgCount === 0) {
        return {
          ok: false,
          reason: 'Current offering has no packages',
          details: `Offering "${offerings.current.identifier}" is marked Current in RevenueCat but contains zero packages. In RC, open the offering and add packages with identifiers $rc_weekly, $rc_annual, $rc_lifetime mapped to your three products.`,
        };
      }
      return { ok: true, offering: offerings.current };
    }
    const allIds = Object.keys(offerings.all);
    if (allIds.length === 0) {
      return {
        ok: false,
        reason: 'No offerings found in RevenueCat',
        details: 'RevenueCat returned an empty offerings list. Either (a) the app is configured with the wrong RC API key, (b) RevenueCat has not synced products from App Store Connect yet (give it up to 6 hours after first IAP setup), or (c) you have not created an offering at all in the RC dashboard.',
      };
    }
    return {
      ok: false,
      reason: 'No offering marked "Current" in RevenueCat',
      details: `RevenueCat returned ${allIds.length} offering(s) (${allIds.join(', ')}) but none is marked as the Current offering. In RC → Offerings, click the three-dot menu on your offering and choose "Make Current".`,
    };
  } catch (e: any) {
    return {
      ok: false,
      reason: 'RevenueCat threw an error',
      details: e?.message ?? String(e),
    };
  }
}

// Purchase a package
export async function purchasePackage(pkg: PurchasesPackage): Promise<{
  success: boolean;
  customerInfo?: CustomerInfo;
  error?: string;
  entitlementMismatch?: { expected: string; activeIds: string[] };
}> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    const isPro = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
    if (isPro) return { success: true, customerInfo };
    // Apple charged successfully but RevenueCat says our expected entitlement
    // is not active. Almost always a dashboard config bug (entitlement named
    // differently, or products not attached to it). Surface it.
    return {
      success: false,
      customerInfo,
      entitlementMismatch: {
        expected: ENTITLEMENT_ID,
        activeIds: Object.keys(customerInfo.entitlements.active),
      },
    };
  } catch (e: any) {
    if (e.userCancelled) {
      return { success: false, error: 'cancelled' };
    }
    console.log('Purchase error:', e);
    return { success: false, error: e.message || 'Purchase failed' };
  }
}

// Restore purchases
export async function restorePurchases(): Promise<{
  success: boolean;
  isPro: boolean;
  error?: string;
  activeEntitlementIds?: string[];
}> {
  try {
    const customerInfo = await Purchases.restorePurchases();
    const isPro = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
    return {
      success: true,
      isPro,
      activeEntitlementIds: Object.keys(customerInfo.entitlements.active),
    };
  } catch (e: any) {
    console.log('Restore error:', e);
    return { success: false, isPro: false, error: e.message || 'Restore failed' };
  }
}

// Get package by identifier
export function getPackageByType(offering: PurchasesOffering, type: 'weekly' | 'yearly' | 'lifetime'): PurchasesPackage | null {
  switch (type) {
    case 'weekly':
      return offering.weekly || offering.availablePackages.find(p => p.identifier === '$rc_weekly') || null;
    case 'yearly':
      return offering.annual || offering.availablePackages.find(p => p.identifier === '$rc_annual') || null;
    case 'lifetime':
      return offering.lifetime || offering.availablePackages.find(p => p.identifier === '$rc_lifetime') || null;
    default:
      return null;
  }
}
