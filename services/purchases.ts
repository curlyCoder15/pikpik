import Purchases, { 
  PurchasesPackage, 
  CustomerInfo,
  PurchasesOffering,
} from 'react-native-purchases';
import { Platform } from 'react-native';

const API_KEY = 'appl_AXIctHEXZBeWCJugllKyAWfmKvC';
const ENTITLEMENT_ID = 'pro';

// Initialize RevenueCat
export async function initializePurchases(): Promise<void> {
  if (Platform.OS === 'ios') {
    await Purchases.configure({ apiKey: API_KEY });
  }
  // For Android, add your Google API key here later:
  // else if (Platform.OS === 'android') {
  //   await Purchases.configure({ apiKey: 'goog_YOUR_KEY' });
  // }
}

// Check if user has Pro entitlement
export async function checkProStatus(): Promise<boolean> {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
  } catch (e) {
    console.log('Error checking pro status:', e);
    return false;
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

// Purchase a package
export async function purchasePackage(pkg: PurchasesPackage): Promise<{ success: boolean; customerInfo?: CustomerInfo; error?: string }> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    const isPro = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
    return { success: isPro, customerInfo };
  } catch (e: any) {
    if (e.userCancelled) {
      return { success: false, error: 'cancelled' };
    }
    console.log('Purchase error:', e);
    return { success: false, error: e.message || 'Purchase failed' };
  }
}

// Restore purchases
export async function restorePurchases(): Promise<{ success: boolean; isPro: boolean; error?: string }> {
  try {
    const customerInfo = await Purchases.restorePurchases();
    const isPro = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
    return { success: true, isPro };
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
