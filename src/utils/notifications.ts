import { formatMoney, type InvoiceDoc, type TripDoc, type VehicleDoc, type Workspace } from '../crmStore';

export interface NotificationItem {
  id: string;
  kind: 'pending' | 'compliance' | 'service';
  level: 'danger' | 'warning' | 'info';
  title: string;
  detail: string;
  targetTab: 'fleet' | 'trips' | 'finance' | 'bike';
}

export function buildNotifications(
  workspace: Workspace,
  vehicles: VehicleDoc[],
  trips: TripDoc[],
  invoices: InvoiceDoc[],
  mode: 'rider' | 'fleet' | 'all' = 'all'
): NotificationItem[] {
  const items: NotificationItem[] = [];
  const cur = workspace.currency || 'INR';

  if (mode === 'fleet' || mode === 'all') {
    // 1. Pending Invoices (Unpaid / Partial)
    for (const inv of invoices) {
      if (inv.status !== 'paid') {
        const due = Math.max(0, Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0));
        items.push({
          id: `inv-${inv.id}`,
          kind: 'pending',
          level: 'warning',
          title: `Pending Invoice: ${inv.invoiceNo}`,
          detail: `${inv.customerCompany} • Balance Due: ${formatMoney(due, cur)} (Due ${inv.dueDate})`,
          targetTab: 'finance',
        });
      }
    }

    // 2. Pending PODs & Active Trips
    for (const tr of trips) {
      if (tr.status !== 'delivered' && tr.status !== 'cancelled') {
        items.push({
          id: `trip-${tr.id}`,
          kind: 'pending',
          level: 'info',
          title: `Pending Delivery / POD: ${tr.lrNumber}`,
          detail: `${tr.origin} → ${tr.destination} • ${tr.registrationNo} (${tr.status.replace('_', ' ')})`,
          targetTab: 'trips',
        });
      } else if (tr.podStatus !== 'verified') {
        items.push({
          id: `pod-${tr.id}`,
          kind: 'pending',
          level: 'warning',
          title: `POD Verification Pending: ${tr.lrNumber}`,
          detail: `${tr.customerCompany} • Verify POD before final billing`,
          targetTab: 'trips',
        });
      }
    }
  }

  // 3. Vehicle Compliance Expiries (within 60 days)
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + 60);
  const scopedVehicles =
    mode === 'all'
      ? vehicles
      : vehicles.filter((v) => {
          const isPersonal = /bike|2-wheeler|scooter|taxi|cab|auto/i.test(v.type);
          return mode === 'rider' ? isPersonal : !isPersonal;
        });

  for (const v of scopedVehicles) {
    const checks: Array<{ label: string; date: string }> = [
      { label: 'Insurance', date: v.insuranceExpiry },
      { label: 'Permit', date: v.permitExpiry },
      { label: 'Fitness', date: v.fitnessExpiry },
    ];
    for (const c of checks) {
      if (c.date && new Date(c.date) <= cutoff) {
        items.push({
          id: `comp-${v.id}-${c.label}`,
          kind: 'compliance',
          level: 'danger',
          title: `${c.label} Expiring: ${v.registrationNo}`,
          detail: `${v.type} (${v.makeModel}) • Expires on ${c.date}`,
          targetTab: mode === 'rider' ? 'bike' : 'fleet',
        });
      }
    }
  }

  // 4. Individual Bike / Taxi Service Reminder Provision
  if (mode === 'rider' || mode === 'all') {
    const personalVehicles = vehicles.filter((v) => /bike|2-wheeler|scooter|taxi|cab|auto/i.test(v.type));
    for (const pv of personalVehicles) {
      const mod = pv.odometerKm % 2500;
      const rem = Math.max(0, 2500 - mod);
      if (rem <= 1200) {
        items.push({
          id: `svc-${pv.id}`,
          kind: 'service',
          level: rem <= 400 ? 'warning' : 'info',
          title: `Service Countdown: ${pv.registrationNo}`,
          detail: `${pv.type} • Engine oil & service due in ${rem.toLocaleString('en-IN')} km`,
          targetTab: 'bike',
        });
      }
    }
  }

  return items;
}
