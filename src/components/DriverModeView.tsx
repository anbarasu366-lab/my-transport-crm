import { useState } from 'react';
import { Camera, Fuel, CheckCircle2, FileCheck2, Sparkles, Bike } from 'lucide-react';
import { addBikeLogDoc, addExpenseDoc, updateTripStatusDoc, type BikeLogDoc, type TripDoc, type VehicleDoc } from '../crmStore';
import { apiUrl } from '../utils/api';

interface Props {
  uid: string;
  trips: TripDoc[];
  vehicles: VehicleDoc[];
  onRefresh: () => void | Promise<void>;
  mode?: 'rider' | 'fleet';
}

export function DriverModeView({ uid, trips, vehicles, onRefresh, mode = 'fleet' }: Props) {
  const riderVehicles = vehicles.filter((v) => /bike|2-wheeler|scooter|auto|taxi|cab/i.test(v.type));
  const scopedVehicles = mode === 'rider' && riderVehicles.length > 0 ? riderVehicles : vehicles;

  const activeTrips = trips.filter((t) => t.status !== 'delivered' && t.status !== 'cancelled');
  const [selectedTripId, setSelectedTripId] = useState(activeTrips[0]?.id || trips[0]?.id || '');
  const [receiverName, setReceiverName] = useState('');
  const [podFileName, setPodFileName] = useState('');
  const [podSuccess, setPodSuccess] = useState('');

  // Rider Quick Shift Check-In
  const [shiftPlatform, setShiftPlatform] = useState<BikeLogDoc['platform']>('Rapido');
  const [shiftKm, setShiftKm] = useState('45');
  const [shiftEarnings, setShiftEarnings] = useState('850');
  const [shiftFuel, setShiftFuel] = useState('120');
  const [shiftMsg, setShiftMsg] = useState('');

  // Fuel / Toll Receipt OCR
  const [receiptText, setReceiptText] = useState(
    mode === 'rider'
      ? 'IndianOil Petrol Pump 2.8 Ltrs Total Rs. 300'
      : 'HPCL Highway Pump Diesel 52.4 Ltrs Total Rs. 4950'
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState(scopedVehicles[0]?.id || vehicles[0]?.id || '');
  const [ocrResult, setOcrResult] = useState<{
    category: string;
    amount: number;
    liters: number;
    vendor: string;
    date: string;
  } | null>(null);
  const [ocrMsg, setOcrMsg] = useState('');

  async function handleQuickShiftCheckIn() {
    setShiftMsg('');
    const veh = scopedVehicles.find((v) => v.id === selectedVehicleId) || scopedVehicles[0];
    const gross = Number(shiftEarnings || 0);
    await addBikeLogDoc(uid, {
      vehicleId: veh?.id || 'personal-bike',
      registrationNo: veh?.registrationNo || 'MY-BIKE-01',
      platform: shiftPlatform,
      earningsAmount: gross,
      ridesCount: 10,
      cashAmount: Math.round(gross * 0.6),
      onlineAmount: Math.round(gross * 0.4),
      commissionAmount: Math.round(gross * 0.12),
      emiShare: 150,
      logDate: new Date().toISOString().slice(0, 10),
      dailyKm: Number(shiftKm || 0),
      fuelLiters: Number((Number(shiftFuel || 0) / 104).toFixed(1)),
      fuelAmount: Number(shiftFuel || 0),
      repairAmount: 0,
      repairNotes: `Mobile Check-In • ${shiftPlatform}`,
    });
    setShiftMsg(`Logged ${shiftPlatform} Mobile Check-In: ₹${gross.toLocaleString('en-IN')} (${shiftKm} km) for ${veh?.registrationNo || 'Vehicle'}.`);
    await onRefresh();
  }

  async function handleSubmitPod() {
    setPodSuccess('');
    const trip = trips.find((t) => t.id === selectedTripId);
    if (!trip) return;
    await updateTripStatusDoc(trip, 'delivered', 'verified');
    setPodSuccess(
      `POD recorded for ${trip.lrNumber}${receiverName ? ` (Receiver: ${receiverName})` : ''}${
        podFileName ? ` • File: ${podFileName}` : ''
      }. Trip marked Delivered.`
    );
    setReceiverName('');
    setPodFileName('');
    await onRefresh();
  }

  async function handleRunOcr(fileHint?: string, imageBase64?: string, mimeType?: string) {
    setOcrMsg('');
    const res = await fetch(apiUrl('/api/driver/ocr-receipt'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: fileHint || '',
        rawText: receiptText,
        ...(imageBase64 ? { imageBase64, mimeType } : {}),
      }),
    });
    const data = await res.json();
    if (data.ok && data.extracted) {
      setOcrResult(data.extracted);
    }
  }

  async function handleSaveOcrExpense() {
    if (!ocrResult) return;
    const veh = scopedVehicles.find((v) => v.id === selectedVehicleId) || vehicles.find((v) => v.id === selectedVehicleId);
    await addExpenseDoc(uid, {
      vehicleId: veh?.id || '',
      tripId: mode === 'fleet' ? selectedTripId || '' : '',
      registrationNo: veh?.registrationNo || (mode === 'rider' ? 'MY-BIKE-01' : 'Fleet'),
      lrNumber: mode === 'fleet' ? trips.find((t) => t.id === selectedTripId)?.lrNumber || '' : '',
      category: ocrResult.category,
      amount: ocrResult.amount,
      description: `Driver OCR • ${ocrResult.vendor}${ocrResult.liters ? ` (${ocrResult.liters} L)` : ''}`,
      expenseDate: ocrResult.date,
    });
    setOcrMsg(`Logged ₹${ocrResult.amount.toLocaleString('en-IN')} (${ocrResult.category}) to ${mode === 'rider' ? 'Rider' : 'Fleet'} Expenses.`);
    setOcrResult(null);
    await onRefresh();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card">
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
          {mode === 'rider' ? 'Rider & Taxi Mobile Console (Petrol / CNG / Shift OCR)' : 'Driver Mobile Console (Android & Field Mode)'}
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          {mode === 'rider'
            ? 'Built for the road: 10-second shift check-in and instant Petrol / CNG / Repair bill scanning with AI OCR.'
            : 'Simplified 2-action field workflow for drivers: upload Proof of Delivery (POD) photos and snap diesel/toll receipts with AI OCR.'}
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {mode === 'rider' ? (
          /* Rider Mode Action 1: Quick Shift & Odometer Check-In */
          <div className="card" style={{ borderTop: '4px solid #0284c7' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <Bike size={20} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: '1.02rem' }}>1. Quick Shift &amp; Odometer Check-In</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="field">
                <span>Client / Platform</span>
                <select value={shiftPlatform} onChange={(e) => setShiftPlatform(e.target.value as BikeLogDoc['platform'])}>
                  <option value="Rapido">Rapido</option>
                  <option value="Uber">Uber</option>
                  <option value="Ola">Ola</option>
                  <option value="Personal">Personal</option>
                  <option value="Direct Client">Direct Client</option>
                </select>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(95px, 1fr))', gap: 8 }}>
                <label className="field" style={{ minWidth: 0 }}>
                  <span>KM Driven</span>
                  <input style={{ width: '100%', minWidth: 0 }} type="number" value={shiftKm} onChange={(e) => setShiftKm(e.target.value)} />
                </label>
                <label className="field" style={{ minWidth: 0 }}>
                  <span>Gross (₹)</span>
                  <input style={{ width: '100%', minWidth: 0 }} type="number" value={shiftEarnings} onChange={(e) => setShiftEarnings(e.target.value)} />
                </label>
                <label className="field" style={{ minWidth: 0 }}>
                  <span>Fuel (₹)</span>
                  <input style={{ width: '100%', minWidth: 0 }} type="number" value={shiftFuel} onChange={(e) => setShiftFuel(e.target.value)} />
                </label>
              </div>
              <button id="mobile-shift-checkin-btn" type="button" className="btn btn-primary" onClick={handleQuickShiftCheckIn}>
                <CheckCircle2 size={16} /> Log Mobile Shift Check-In
              </button>
              {shiftMsg && <div className="alert alert-info">{shiftMsg}</div>}
            </div>
          </div>
        ) : (
          /* Fleet Mode Action 1: POD Upload */
          <div className="card" style={{ borderTop: '4px solid #0284c7' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <FileCheck2 size={20} color="#0284c7" />
              <h3 style={{ margin: 0, fontSize: '1.02rem' }}>1. Upload POD &amp; Mark Delivered</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="field">
                <span>Assigned Trip / LR</span>
                <select value={selectedTripId} onChange={(e) => setSelectedTripId(e.target.value)}>
                  {trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.lrNumber} • {t.origin} → {t.destination} ({t.status})
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Receiver Name / Signature Note</span>
                <input
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="e.g. Ramesh (Warehouse Incharge)"
                />
              </label>
              <label className="field">
                <span>Capture / Attach POD Photo</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  capture="environment"
                  onChange={(e) => setPodFileName(e.target.files?.[0]?.name || 'pod_photo.jpg')}
                />
              </label>
              <button type="button" className="btn btn-primary" onClick={handleSubmitPod} disabled={!selectedTripId}>
                <Camera size={16} /> Submit POD &amp; Complete Trip
              </button>
              {podSuccess && <div className="alert alert-info">{podSuccess}</div>}
            </div>
          </div>
        )}

        {/* Action 2: Fuel / Toll Bill OCR */}
        <div className="card" style={{ borderTop: '4px solid #16a34a' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Fuel size={20} color="#16a34a" />
            <h3 style={{ margin: 0, fontSize: '1.02rem' }}>
              {mode === 'rider' ? '2. Snap Petrol / CNG / Repair Receipt (AI OCR)' : '2. Snap Diesel / Toll Receipt (AI OCR)'}
            </h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label className="field">
              <span>{mode === 'rider' ? 'Bike / Auto / Cab' : 'Vehicle'}</span>
              <select value={selectedVehicleId} onChange={(e) => setSelectedVehicleId(e.target.value)}>
                {scopedVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.registrationNo} ({v.type})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Upload Receipt Photo</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    handleRunOcr(file.name, typeof reader.result === 'string' ? reader.result : undefined, file.type);
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
            <label className="field">
              <span>Receipt Text / Slip Details</span>
              <input value={receiptText} onChange={(e) => setReceiptText(e.target.value)} />
            </label>
            <button type="button" className="btn btn-secondary" onClick={() => handleRunOcr()}>
              <Sparkles size={15} /> Extract Amount &amp; Liters via AI OCR
            </button>

            {ocrResult && (
              <div style={{ padding: 12, borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Extracted Receipt Data</div>
                <div style={{ fontSize: '0.84rem' }}>
                  Vendor: <strong>{ocrResult.vendor}</strong> • Category: <strong>{ocrResult.category.toUpperCase()}</strong>
                  <br />
                  Amount: <strong className="mono">₹{ocrResult.amount.toLocaleString('en-IN')}</strong>
                  {ocrResult.liters > 0 && ` • ${ocrResult.liters} Liters`}
                </div>
                <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={handleSaveOcrExpense}>
                  <CheckCircle2 size={14} /> Confirm &amp; Log Expense
                </button>
              </div>
            )}
            {ocrMsg && <div className="alert alert-info">{ocrMsg}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
