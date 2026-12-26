import { useEffect, useState } from 'react';
import {
  Radio,
  CreditCard,
  MessageSquare,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Send,
  Upload,
  ExternalLink,
  Navigation,
} from 'lucide-react';
import {
  addExpenseDoc,
  generateUpiPayUri,
  type CustomerDoc,
  type InvoiceDoc,
  type TripDoc,
  type VehicleDoc,
  type Workspace,
} from '../crmStore';
import { apiUrl } from '../utils/api';

interface GpsPing {
  vehicleNo: string;
  lat: number;
  lng: number;
  speedKmph: number;
  ignition: boolean;
  city: string;
  provider: string;
  batteryPct: number;
  updatedAt: string;
  alert?: string;
}

interface FastagReconcileItem {
  vehicleNo: string;
  plazaName: string;
  amount: number;
  date: string;
  txnId: string;
  matchedTripId: string;
  matchedLrNumber: string;
  category: string;
  notes: string;
}

interface Props {
  uid: string;
  workspace: Workspace;
  vehicles: VehicleDoc[];
  trips: TripDoc[];
  invoices: InvoiceDoc[];
  customers: CustomerDoc[];
  onRefresh: () => void | Promise<void>;
}

const SAMPLE_FASTAG_CSV = `VehicleNo,PlazaName,Amount,Date,TxnId
MH-12-TR-4401,Khalapur Toll Plaza (Mumbai-Pune Expy),320,2026-12-24,FT-990121
GJ-05-BX-8821,Bharuch NH-48 Toll Plaza,485,2026-12-24,FT-990122
MH-12-TR-4401,Talegaon Toll Plaza,240,2026-12-24,FT-990123`;

export function AutomationHubView({ uid, workspace, vehicles, trips, invoices, customers, onRefresh }: Props) {
  const [subTab, setSubTab] = useState<'gps' | 'fastag' | 'whatsapp'>('gps');

  // GPS State
  const [gpsList, setGpsList] = useState<GpsPing[]>([]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [simVehicle, setSimVehicle] = useState(vehicles[0]?.registrationNo || 'MH-12-TR-4401');
  const [simCity, setSimCity] = useState('Pune Ring Road NH-48');
  const [simSpeed, setSimSpeed] = useState('72');
  const [gpsMsg, setGpsMsg] = useState('');

  // FASTag State
  const [fastagCsv, setFastagCsv] = useState(SAMPLE_FASTAG_CSV);
  const [fastagPreview, setFastagPreview] = useState<FastagReconcileItem[]>([]);
  const [fastagStatus, setFastagStatus] = useState('');

  // WhatsApp State
  const [waMode, setWaMode] = useState<'lr' | 'pod' | 'invoice_reminder'>('lr');
  const [selectedTripId, setSelectedTripId] = useState(trips[0]?.id || '');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(invoices[0]?.id || '');
  const [waPhone, setWaPhone] = useState('9820012345');
  const [waResult, setWaResult] = useState<{ url: string; mode: string; message: string } | null>(null);
  const [devices, setDevices] = useState<Array<{ imei: string; vehicleNo: string; provider: string }>>([]);
  const [bindImei, setBindImei] = useState('');
  const [bindVeh, setBindVeh] = useState(vehicles[0]?.registrationNo || 'MH-12-TR-4401');
  const [bindProvider, setBindProvider] = useState('Teltonika FMB920');

  async function loadGps() {
    setGpsLoading(true);
    try {
      const res = await fetch(apiUrl('/api/gps/live'));
      const data = await res.json();
      if (data.ok && Array.isArray(data.vehicles)) {
        setGpsList(data.vehicles);
      }
      if (data.ok && Array.isArray(data.devices)) {
        setDevices(data.devices);
      }
    } catch {
      // Fallback if offline
    } finally {
      setGpsLoading(false);
    }
  }

  async function handleBindImei() {
    if (!bindImei.trim() || !bindVeh.trim()) return;
    const res = await fetch(apiUrl('/api/gps/devices'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imei: bindImei.trim(), vehicleNo: bindVeh.trim(), provider: bindProvider }),
    });
    const data = await res.json();
    if (data.ok) {
      setGpsMsg(`Bound GPS IMEI ${data.binding.imei} → ${data.binding.vehicleNo}`);
      setBindImei('');
      await loadGps();
    }
  }

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/gps/live'))
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data.ok) return;
        if (Array.isArray(data.vehicles)) setGpsList(data.vehicles);
        if (Array.isArray(data.devices)) setDevices(data.devices);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleSimulateGps() {
    setGpsMsg('');
    try {
      const res = await fetch(apiUrl('/api/webhooks/gps'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleNo: simVehicle,
          city: simCity,
          speedKmph: Number(simSpeed || 0),
          lat: 18.5204 + (Math.random() - 0.5) * 0.1,
          lng: 73.8567 + (Math.random() - 0.5) * 0.1,
          provider: 'AIS-140 / Live Webhook',
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setGpsMsg(`GPS ping ingested for ${data.telemetry.vehicleNo} (${data.telemetry.speedKmph} km/h).`);
        await loadGps();
      }
    } catch {
      setGpsMsg('Failed to reach GPS webhook endpoint.');
    }
  }

  async function handleFastagReconcile() {
    setFastagStatus('');
    try {
      const res = await fetch(apiUrl('/api/integrations/fastag/reconcile'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csvText: fastagCsv,
          activeTrips: trips.map((t) => ({ id: t.id, registrationNo: t.registrationNo, lrNumber: t.lrNumber })),
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setFastagPreview(data.expensesToCreate || []);
        setFastagStatus(
          `Parsed ${data.totalCount} toll transactions (₹${Number(data.totalAmount || 0).toLocaleString('en-IN')}). Matched ${data.matchedCount} to active trips.`
        );
      }
    } catch {
      setFastagStatus('Error parsing FASTag CSV.');
    }
  }

  async function handlePostFastagExpenses() {
    if (!fastagPreview.length) return;
    for (const item of fastagPreview) {
      const veh = vehicles.find((v) => v.registrationNo.toUpperCase() === item.vehicleNo);
      await addExpenseDoc(uid, {
        vehicleId: veh?.id || '',
        tripId: item.matchedTripId,
        registrationNo: item.vehicleNo,
        lrNumber: item.matchedLrNumber,
        category: 'toll',
        amount: item.amount,
        description: item.notes,
        expenseDate: item.date,
      });
    }
    setFastagStatus(`Posted ${fastagPreview.length} FASTag toll expenses to Finance & Trip Ledger.`);
    setFastagPreview([]);
    await onRefresh();
  }

  async function handleWhatsAppDispatch() {
    const trip = trips.find((t) => t.id === selectedTripId);
    const inv = invoices.find((i) => i.id === selectedInvoiceId);
    const cust = customers.find((c) => c.id === (waMode === 'invoice_reminder' ? inv?.customerId : trip?.customerId));
    const targetPhone = cust?.phone || waPhone;

    const upiUri =
      waMode === 'invoice_reminder' && inv
        ? generateUpiPayUri({
            payeeName: workspace.name,
            amount: Math.max(1, inv.totalAmount - inv.paidAmount),
            note: `Invoice ${inv.invoiceNo}`,
          })
        : undefined;

    const res = await fetch(apiUrl('/api/integrations/whatsapp/dispatch'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: targetPhone,
        type: waMode,
        partyName: cust?.company || (waMode === 'invoice_reminder' ? inv?.customerCompany : trip?.customerCompany) || 'Partner',
        referenceNo: waMode === 'invoice_reminder' ? inv?.invoiceNo : trip?.lrNumber,
        amount: inv ? inv.totalAmount - inv.paidAmount : trip?.freightAmount,
        origin: trip?.origin,
        destination: trip?.destination,
        upiUri,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      setWaResult({ url: data.whatsappUrl, mode: data.mode, message: data.message });
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Telematics, FASTag &amp; WhatsApp Automation Hub</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Live AIS-140 GPS webhook ingestion, NHAI FASTag toll reconciliation, and WhatsApp Business party alerts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className={`btn btn-sm ${subTab === 'gps' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSubTab('gps')}>
            <Radio size={15} /> Live GPS &amp; AIS-140
          </button>
          <button type="button" className={`btn btn-sm ${subTab === 'fastag' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSubTab('fastag')}>
            <CreditCard size={15} /> FASTag Toll Sync
          </button>
          <button type="button" className={`btn btn-sm ${subTab === 'whatsapp' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setSubTab('whatsapp')}>
            <MessageSquare size={15} /> WhatsApp Dispatch
          </button>
        </div>
      </div>

      {subTab === 'gps' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Live Fleet GPS Feed</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadGps} disabled={gpsLoading}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {gpsList.map((g) => (
                <div
                  key={g.vehicleNo}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Navigation size={14} color={g.ignition ? '#16a34a' : '#64748b'} />
                      <span>{g.vehicleNo}</span>
                      <span className={`badge ${g.ignition ? 'badge-success' : 'badge-warning'}`}>
                        {g.ignition ? `${g.speedKmph} km/h` : 'Parked'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {g.city} • {g.lat.toFixed(4)}, {g.lng.toFixed(4)} • {g.provider}
                    </div>
                    {g.alert && (
                      <div style={{ fontSize: '0.78rem', color: '#dc2626', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <AlertTriangle size={13} /> {g.alert}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <div>Bat: {g.batteryPct}%</div>
                    <div>{new Date(g.updatedAt).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 8px', fontSize: '1rem' }}>AIS-140 / Teltonika Webhook Tester</h3>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 0 }}>
              Endpoint: <code className="mono">POST /api/webhooks/gps</code>
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="field">
                <span>Vehicle Registration</span>
                <input value={simVehicle} onChange={(e) => setSimVehicle(e.target.value)} placeholder="MH-12-TR-4401" />
              </label>
              <label className="field">
                <span>Current Highway / Location</span>
                <input value={simCity} onChange={(e) => setSimCity(e.target.value)} placeholder="Surat NH-48" />
              </label>
              <label className="field">
                <span>Speed (km/h) — &gt;80 triggers overspeed alert</span>
                <input type="number" value={simSpeed} onChange={(e) => setSimSpeed(e.target.value)} />
              </label>
              <button type="button" className="btn btn-primary" onClick={handleSimulateGps}>
                <Send size={15} /> Send GPS Ping to Webhook
              </button>
              {gpsMsg && (
                <div className="alert alert-info" style={{ marginTop: 4 }}>
                  {gpsMsg}
                </div>
              )}

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 4 }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 6 }}>Bind AIS-140 / Teltonika Hardware IMEI</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input value={bindImei} onChange={(e) => setBindImei(e.target.value)} placeholder="15-digit IMEI" />
                  <input value={bindVeh} onChange={(e) => setBindVeh(e.target.value)} placeholder="MH-12-TR-4401" />
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <input style={{ flex: 1 }} value={bindProvider} onChange={(e) => setBindProvider(e.target.value)} placeholder="Provider (e.g. Teltonika FMB920)" />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleBindImei}>
                    Bind IMEI
                  </button>
                </div>
                {devices.length > 0 && (
                  <div style={{ marginTop: 8, fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    Bound IMEIs: {devices.map((d) => `${d.imei} → ${d.vehicleNo}`).join(' | ')}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'fastag' && (
        <div className="card">
          <h3 style={{ margin: '0 0 8px', fontSize: '1rem' }}>NHAI FASTag Statement Auto-Reconciliation</h3>
          <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: 0 }}>
            Paste or upload your FASTag CSV (`VehicleNo,PlazaName,Amount,Date,TxnId`). The engine auto-matches vehicles to active trips and posts toll expenses.
          </p>
          <textarea
            rows={5}
            value={fastagCsv}
            onChange={(e) => setFastagCsv(e.target.value)}
            style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.82rem', padding: 10, borderRadius: 8, border: '1px solid var(--border)' }}
          />
          <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={handleFastagReconcile}>
              <Upload size={15} /> Auto-Match FASTag Statement
            </button>
            {fastagPreview.length > 0 && (
              <button type="button" className="btn btn-secondary" onClick={handlePostFastagExpenses}>
                <CheckCircle2 size={15} /> Post {fastagPreview.length} Tolls to Expenses
              </button>
            )}
          </div>
          {fastagStatus && (
            <div className="alert alert-info" style={{ marginTop: 12 }}>
              {fastagStatus}
            </div>
          )}
          {fastagPreview.length > 0 && (
            <div style={{ overflowX: 'auto', marginTop: 12 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>Toll Plaza</th>
                    <th>Matched LR</th>
                    <th>Date</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {fastagPreview.map((item) => (
                    <tr key={item.txnId}>
                      <td className="mono">{item.vehicleNo}</td>
                      <td>{item.plazaName}</td>
                      <td>{item.matchedLrNumber || 'Unassigned'}</td>
                      <td>{item.date}</td>
                      <td className="mono">₹{item.amount.toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'whatsapp' && (
        <div className="card">
          <h3 style={{ margin: '0 0 8px', fontSize: '1rem' }}>WhatsApp Business Auto-Dispatch (LR, POD &amp; Invoice UPI)</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginTop: 12 }}>
            <label className="field">
              <span>Alert Type</span>
              <select value={waMode} onChange={(e) => setWaMode(e.target.value as 'lr' | 'pod' | 'invoice_reminder')}>
                <option value="lr">Lorry Receipt (LR) Dispatch</option>
                <option value="pod">Proof of Delivery (POD) Confirmation</option>
                <option value="invoice_reminder">Overdue GST Invoice + UPI Link</option>
              </select>
            </label>

            {waMode === 'invoice_reminder' ? (
              <label className="field">
                <span>Select GST Invoice</span>
                <select value={selectedInvoiceId} onChange={(e) => setSelectedInvoiceId(e.target.value)}>
                  {invoices.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.invoiceNo} — {i.customerCompany} (₹{i.totalAmount.toLocaleString('en-IN')})
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="field">
                <span>Select Trip / LR</span>
                <select value={selectedTripId} onChange={(e) => setSelectedTripId(e.target.value)}>
                  {trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.lrNumber} — {t.origin} → {t.destination}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="field">
              <span>Fallback WhatsApp Number</span>
              <input value={waPhone} onChange={(e) => setWaPhone(e.target.value)} placeholder="9820012345" />
            </label>
          </div>

          <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={handleWhatsAppDispatch}>
              <MessageSquare size={15} /> Prepare &amp; Dispatch WhatsApp Alert
            </button>
            {([1, 3, 7] as const).map((day) => (
              <button
                key={day}
                id={`wa-drip-day-${day}`}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={async () => {
                  const res = await fetch(apiUrl('/api/integrations/whatsapp/drip'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phone: waPhone, riderName: workspace.name, dayStep: day }),
                  });
                  const data = await res.json();
                  setWaResult({ mode: data.mode, url: data.whatsappUrl, message: data.message });
                }}
              >
                Day-{day} Rider Drip
              </button>
            ))}
          </div>

          {waResult && (
            <div style={{ marginTop: 14, padding: 14, borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <div style={{ fontWeight: 700, color: '#166534', marginBottom: 6 }}>
                Ready ({waResult.mode === 'whatsapp_business_api' ? 'Sent via WhatsApp Business API' : 'Instant WhatsApp Link Ready'})
              </div>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '0.85rem', margin: '0 0 10px' }}>
                {waResult.message}
              </pre>
              <a href={waResult.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                Open in WhatsApp <ExternalLink size={14} />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
