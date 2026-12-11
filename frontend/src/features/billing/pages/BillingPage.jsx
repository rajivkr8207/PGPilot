import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import DataTable from '../../../components/common/DataTable.jsx';
import InputField from '../../../components/common/InputField.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import OperationsLayout from '../../shared/components/OperationsLayout.jsx';
import { useBilling } from '../hooks/useBilling.js';

const TABS = [
  { id: 'rents', label: 'Monthly Rents' },
  { id: 'bills', label: 'Electricity Bills' },
  { id: 'readings', label: 'Meter Readings' },
  { id: 'payments', label: 'Payment Ledger' },
];

export default function BillingPage() {
  const {
    rents,
    bills,
    readings,
    payments,
    tenants,
    rooms,
    loading,
    actionLoading,
    error,
    loadBilling,
    addRent,
    payRent,
    addMeterReading,
    addElectricBill,
    addPayment,
  } = useBilling();

  const [tab, setTab] = useState('rents');
  const [rentModal, setRentModal] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [readingModal, setReadingModal] = useState(false);
  const [billModal, setBillModal] = useState(false);

  const now = new Date();
  const rentForm = useForm({
    defaultValues: {
      tenantId: '',
      billingMonth: now.getMonth() + 1,
      billingYear: now.getFullYear(),
      rentAmount: '',
      dueDate: now.toISOString().split('T')[0],
    },
  });
  const payForm = useForm({
    defaultValues: { amount: '', paymentMethod: 'cash', transactionId: '', notes: '' },
  });
  const readingForm = useForm({ defaultValues: { roomId: '', currentReading: '' } });
  const billForm = useForm({
    defaultValues: {
      meterReadingId: '',
      billingMonth: now.getMonth() + 1,
      billingYear: now.getFullYear(),
      ratePerUnit: 8,
      dueDate: now.toISOString().split('T')[0],
    },
  });

  useEffect(() => {
    loadBilling();
  }, [loadBilling]);

  const onCreateRent = async (values) => {
    const tenant = tenants.find((t) => t._id === values.tenantId);
    if (!tenant) return toast.error('Select a valid tenant');
    try {
      await addRent({
        roomId: tenant.roomId?._id || tenant.roomId,
        tenantId: tenant._id,
        billingMonth: Number(values.billingMonth),
        billingYear: Number(values.billingYear),
        rentAmount: Number(values.rentAmount || tenant.monthlyRent),
        dueDate: values.dueDate,
      });
      toast.success('Rent record created');
      setRentModal(false);
      loadBilling();
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to create rent');
    }
  };

  const onRecordPay = async (values) => {
    if (!payTarget) return;
    try {
      if (payTarget.kind === 'rent') {
        await payRent(payTarget.item._id, {
          amount: Number(values.amount),
          paymentMethod: values.paymentMethod,
          ...(values.transactionId?.trim() ? { transactionId: values.transactionId.trim() } : {}),
          ...(values.notes?.trim() ? { notes: values.notes.trim() } : {}),
        });
      } else {
        await addPayment({
          tenantId: payTarget.item.tenantId?._id || payTarget.item.tenantId,
          electricBillId: payTarget.item._id,
          amount: Number(values.amount),
          paymentType: 'electricity',
          paymentMethod: values.paymentMethod,
          ...(values.transactionId?.trim() ? { transactionId: values.transactionId.trim() } : {}),
        });
      }
      toast.success('Payment recorded');
      setPayTarget(null);
      payForm.reset();
      loadBilling();
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Payment failed');
    }
  };

  const onCreateReading = async (values) => {
    try {
      await addMeterReading({
        roomId: values.roomId,
        currentReading: Number(values.currentReading),
      });
      toast.success('Meter reading recorded');
      setReadingModal(false);
      readingForm.reset();
      loadBilling();
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to record reading');
    }
  };

  const onCreateBill = async (values) => {
    try {
      await addElectricBill({
        meterReadingId: values.meterReadingId,
        billingMonth: Number(values.billingMonth),
        billingYear: Number(values.billingYear),
        ratePerUnit: Number(values.ratePerUnit),
        dueDate: values.dueDate,
      });
      toast.success('Electricity bill generated');
      setBillModal(false);
      loadBilling();
    } catch (errMsg) {
      toast.error(typeof errMsg === 'string' ? errMsg : 'Failed to generate bill');
    }
  };

  const rentColumns = [
    {
      key: 'tenant',
      header: 'Tenant',
      render: (r) => (
        <div>
          <p className="font-semibold text-main">{r.tenantId?.userId?.name || '—'}</p>
          <p className="text-xs text-[var(--text-secondary)]">
            Room {r.roomId?.roomNumber || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'period',
      header: 'Period',
      render: (r) => `${r.billingMonth}/${r.billingYear}`,
    },
    {
      key: 'amount',
      header: 'Paid / Total',
      render: (r) => (
        <span className="font-semibold text-main">
          ₹{r.paidAmount} / ₹{r.rentAmount}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge tone={r.status === 'paid' ? 'success' : r.status === 'partially_paid' ? 'warning' : 'danger'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (r) =>
        r.status !== 'paid' && r.status !== 'cancelled' ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              payForm.reset({
                amount: Math.max(1, r.rentAmount - r.paidAmount),
                paymentMethod: 'cash',
                transactionId: '',
              });
              setPayTarget({ kind: 'rent', item: r });
            }}
          >
            Record Payment
          </Button>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">Settled</span>
        ),
    },
  ];

  const billColumns = [
    {
      key: 'tenant',
      header: 'Tenant & Room',
      render: (b) => (
        <div>
          <p className="font-semibold text-main">{b.tenantId?.userId?.name || '—'}</p>
          <p className="text-xs text-[var(--text-secondary)]">Room {b.roomId?.roomNumber || '—'}</p>
        </div>
      ),
    },
    { key: 'units', header: 'Units', render: (b) => `${b.unitsConsumed} kWh @ ₹${b.ratePerUnit}` },
    {
      key: 'amount',
      header: 'Paid / Total',
      render: (b) => `₹${b.paidAmount} / ₹${b.totalAmount}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (b) => (
        <Badge tone={b.status === 'paid' ? 'success' : b.status === 'partially_paid' ? 'warning' : 'danger'}>
          {b.status}
        </Badge>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (b) =>
        b.status !== 'paid' && b.status !== 'cancelled' ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              payForm.reset({
                amount: Math.max(1, b.totalAmount - b.paidAmount),
                paymentMethod: 'upi',
                transactionId: '',
              });
              setPayTarget({ kind: 'bill', item: b });
            }}
          >
            Record Payment
          </Button>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">Settled</span>
        ),
    },
  ];

  const readingColumns = [
    { key: 'room', header: 'Room', render: (m) => `Room ${m.roomId?.roomNumber || '—'}` },
    { key: 'prev', header: 'Previous', render: (m) => m.previousReading },
    { key: 'curr', header: 'Current', render: (m) => m.currentReading },
    { key: 'units', header: 'Units', render: (m) => `${m.unitsConsumed} kWh` },
    {
      key: 'date',
      header: 'Date',
      render: (m) => new Date(m.readingDate).toLocaleDateString('en-IN'),
    },
  ];

  const paymentColumns = [
    {
      key: 'tenant',
      header: 'Tenant',
      render: (p) => p.tenantId?.userId?.name || '—',
    },
    { key: 'type', header: 'Type', render: (p) => <Badge tone="primary">{p.paymentType}</Badge> },
    { key: 'method', header: 'Method', render: (p) => p.paymentMethod },
    { key: 'amount', header: 'Amount', render: (p) => `₹${p.amount}` },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <Badge tone={p.status === 'success' ? 'success' : 'warning'}>{p.status}</Badge>,
    },
    {
      key: 'date',
      header: 'Date',
      render: (p) => new Date(p.paymentDate).toLocaleDateString('en-IN'),
    },
  ];

  return (
    <OperationsLayout
      title="Rent, Electricity & Payments"
      subtitle="Track monthly rents, meter readings, electricity bills, and cash/UPI/online payments."
      actions={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setReadingModal(true)}>
            <Plus className="h-3.5 w-3.5" />
            Meter Reading
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setBillModal(true)}>
            <Plus className="h-3.5 w-3.5" />
            Electric Bill
          </Button>
          <Button
            size="sm"
            onClick={() => setRentModal(true)}
            className="bg-gradient-to-r from-orange-500 to-amber-500 text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Rent
          </Button>
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-orange-500/10 text-orange-600 dark:text-amber-400'
                : 'text-[var(--text-secondary)] hover:bg-surface-soft'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </div>
      )}

      {tab === 'rents' && (
        <DataTable columns={rentColumns} data={rents} rowKey="_id" loading={loading} emptyTitle="No rent records" />
      )}
      {tab === 'bills' && (
        <DataTable columns={billColumns} data={bills} rowKey="_id" loading={loading} emptyTitle="No electricity bills" />
      )}
      {tab === 'readings' && (
        <DataTable columns={readingColumns} data={readings} rowKey="_id" loading={loading} emptyTitle="No meter readings" />
      )}
      {tab === 'payments' && (
        <DataTable columns={paymentColumns} data={payments} rowKey="_id" loading={loading} emptyTitle="No payments recorded" />
      )}

      {/* Create Rent Modal */}
      <Modal open={rentModal} onClose={() => setRentModal(false)} title="Create Monthly Rent">
        <form onSubmit={rentForm.handleSubmit(onCreateRent)} className="grid gap-4">
          <div className="grid gap-1.5">
            <label className="text-sm font-medium text-main" htmlFor="rent-tenant">
              Tenant
            </label>
            <select
              id="rent-tenant"
              className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main"
              {...rentForm.register('tenantId', { required: true })}
            >
              <option value="">Select Tenant</option>
              {tenants.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.userId?.name} — Room {t.roomId?.roomNumber} (₹{t.monthlyRent})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Month (1–12)" name="billingMonth" type="number" {...rentForm.register('billingMonth')} />
            <InputField label="Year" name="billingYear" type="number" {...rentForm.register('billingYear')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Amount (₹)" name="rentAmount" type="number" placeholder="Optional (uses tenant rent)" {...rentForm.register('rentAmount')} />
            <InputField label="Due Date" name="dueDate" type="date" {...rentForm.register('dueDate', { required: true })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setRentModal(false)}>Cancel</Button>
            <Button type="submit" loading={actionLoading} className="bg-gradient-to-r from-orange-500 to-amber-500 text-white">Create</Button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal open={Boolean(payTarget)} onClose={() => setPayTarget(null)} title="Record Payment">
        <form onSubmit={payForm.handleSubmit(onRecordPay)} className="grid gap-4">
          <InputField label="Amount (₹)" name="amount" type="number" {...payForm.register('amount', { required: true, min: 1 })} />
          <div className="grid gap-1.5">
            <label className="text-sm font-medium text-main" htmlFor="pay-method">Method</label>
            <select id="pay-method" className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main" {...payForm.register('paymentMethod')}>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card</option>
            </select>
          </div>
          <InputField label="Transaction ID (optional)" name="transactionId" {...payForm.register('transactionId')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setPayTarget(null)}>Cancel</Button>
            <Button type="submit" loading={actionLoading} className="bg-gradient-to-r from-orange-500 to-amber-500 text-white">Save Payment</Button>
          </div>
        </form>
      </Modal>

      {/* Meter Reading Modal */}
      <Modal open={readingModal} onClose={() => setReadingModal(false)} title="Record Meter Reading">
        <form onSubmit={readingForm.handleSubmit(onCreateReading)} className="grid gap-4">
          <div className="grid gap-1.5">
            <label className="text-sm font-medium text-main" htmlFor="mr-room">Room</label>
            <select id="mr-room" className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main" {...readingForm.register('roomId', { required: true })}>
              <option value="">Select Room</option>
              {rooms.map((r) => (
                <option key={r._id} value={r._id}>Room {r.roomNumber} ({r.pgId?.name})</option>
              ))}
            </select>
          </div>
          <InputField label="Current Reading" name="currentReading" type="number" {...readingForm.register('currentReading', { required: true, min: 0 })} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setReadingModal(false)}>Cancel</Button>
            <Button type="submit" loading={actionLoading} className="bg-gradient-to-r from-orange-500 to-amber-500 text-white">Save Reading</Button>
          </div>
        </form>
      </Modal>

      {/* Generate Electric Bill Modal */}
      <Modal open={billModal} onClose={() => setBillModal(false)} title="Generate Electricity Bill">
        <form onSubmit={billForm.handleSubmit(onCreateBill)} className="grid gap-4">
          <div className="grid gap-1.5">
            <label className="text-sm font-medium text-main" htmlFor="eb-reading">Meter Reading</label>
            <select id="eb-reading" className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-main" {...billForm.register('meterReadingId', { required: true })}>
              <option value="">Select Reading</option>
              {readings.map((m) => (
                <option key={m._id} value={m._id}>
                  Room {m.roomId?.roomNumber} — {m.unitsConsumed} kWh ({new Date(m.readingDate).toLocaleDateString('en-IN')})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Month" name="billingMonth" type="number" {...billForm.register('billingMonth')} />
            <InputField label="Year" name="billingYear" type="number" {...billForm.register('billingYear')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <InputField label="Rate per Unit (₹)" name="ratePerUnit" type="number" {...billForm.register('ratePerUnit')} />
            <InputField label="Due Date" name="dueDate" type="date" {...billForm.register('dueDate', { required: true })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBillModal(false)}>Cancel</Button>
            <Button type="submit" loading={actionLoading} className="bg-gradient-to-r from-orange-500 to-amber-500 text-white">Generate Bill</Button>
          </div>
        </form>
      </Modal>
    </OperationsLayout>
  );
}
