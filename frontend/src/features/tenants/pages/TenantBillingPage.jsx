import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../../components/common/Button.jsx';
import DataTable from '../../../components/common/DataTable.jsx';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import TenantPortalLayout from '../components/TenantPortalLayout.jsx';
import { useTenantPortal } from '../hooks/useTenantPortal.js';
import { formatCurrency, formatDate, titleCase } from '../utils/tenantFormat.js';

let razorpayLoadPromise;

const loadRazorpayCheckout = () => {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayLoadPromise) {
    razorpayLoadPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
      );
      const script = existingScript || document.createElement('script');
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Could not load Razorpay checkout.'));
      if (!existingScript) {
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);
      }
    }).catch((error) => {
      razorpayLoadPromise = null;
      throw error;
    });
  }
  return razorpayLoadPromise;
};

const balanceFor = (record, totalField) =>
  record.status === 'paid' || record.status === 'cancelled'
    ? 0
    : Math.max(0, Number(record[totalField] || 0) - Number(record.paidAmount || 0));

const periodFor = ({ billingMonth, billingYear }) =>
  new Date(Number(billingYear), Number(billingMonth) - 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });

const statusTone = (status) =>
  status === 'paid' || status === 'success'
    ? 'success'
    : status === 'partially_paid' || status === 'pending'
      ? 'warning'
      : status === 'overdue' || status === 'failed'
        ? 'danger'
        : 'neutral';

export default function TenantBillingPage() {
  const { myProfile, rents, bills, payments, portalLoading, portalActionLoading, loadPortal, createPaymentOrder, verifyPayment } =
    useTenantPortal();
  const [payingKey, setPayingKey] = useState('');
  const canPayOnline = myProfile.status !== 'vacated';

  const startPayment = async (record, kind, totalField) => {
    const amount = balanceFor(record, totalField);
    if (amount < 1) return;

    setPayingKey(`${kind}-${record._id}`);
    try {
      await loadRazorpayCheckout();
      const orderData = await createPaymentOrder({
        amount,
        paymentType: kind,
        ...(kind === 'rent' ? { rentId: record._id } : { electricBillId: record._id }),
      });
      const checkout = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        order_id: orderData.order.id,
        name: myProfile.pgId?.name || 'PGPilot',
        description: `${titleCase(kind)} payment · ${periodFor(record)}`,
        prefill: {
          name: myProfile.userId?.name || '',
          email: myProfile.userId?.email || '',
          contact: myProfile.userId?.phone || '',
        },
        theme: {
          color: getComputedStyle(document.documentElement).getPropertyValue('--primary').trim(),
        },
        handler: async (response) => {
          try {
            await verifyPayment(response);
            toast.success('Payment completed successfully');
            loadPortal(true);
          } catch (error) {
            toast.error(typeof error === 'string' ? error : 'Could not verify the payment');
          } finally {
            setPayingKey('');
          }
        },
        modal: {
          ondismiss: () => setPayingKey(''),
        },
      });
      checkout.on('payment.failed', (event) => {
        toast.error(event.error?.description || 'Payment could not be completed');
        setPayingKey('');
      });
      checkout.open();
    } catch (error) {
      setPayingKey('');
      toast.error(typeof error === 'string' ? error : error.message || 'Could not start your payment');
    }
  };

  const rentColumns = [
    { key: 'period', header: 'Billing period', render: periodFor },
    { key: 'dueDate', header: 'Due date', render: (rent) => formatDate(rent.dueDate) },
    {
      key: 'amount',
      header: 'Paid / Total',
      render: (rent) => `${formatCurrency(rent.paidAmount)} / ${formatCurrency(rent.rentAmount)}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (rent) => <Badge tone={statusTone(rent.status)}>{titleCase(rent.status)}</Badge>,
    },
    {
      key: 'action',
      header: 'Balance',
      render: (rent) => {
        const balance = balanceFor(rent, 'rentAmount');
        return balance > 0 && canPayOnline ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-main">{formatCurrency(balance)}</span>
            <Button
              size="sm"
              loading={portalActionLoading && payingKey === `rent-${rent._id}`}
              disabled={Boolean(payingKey) && payingKey !== `rent-${rent._id}`}
              onClick={() => startPayment(rent, 'rent', 'rentAmount')}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white"
            >
              Pay online
            </Button>
          </div>
        ) : balance > 0 ? (
          <span className="text-xs text-[var(--text-secondary)]">Contact PG team</span>
        ) : (
          <span className="text-xs text-[var(--text-secondary)]">Settled</span>
        );
      },
    },
  ];

  const billColumns = [
    { key: 'period', header: 'Billing period', render: periodFor },
    {
      key: 'usage',
      header: 'Usage',
      render: (bill) => `${bill.unitsConsumed} kWh × ${formatCurrency(bill.ratePerUnit)}`,
    },
    { key: 'dueDate', header: 'Due date', render: (bill) => formatDate(bill.dueDate) },
    {
      key: 'amount',
      header: 'Paid / Total',
      render: (bill) => `${formatCurrency(bill.paidAmount)} / ${formatCurrency(bill.totalAmount)}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (bill) => <Badge tone={statusTone(bill.status)}>{titleCase(bill.status)}</Badge>,
    },
    {
      key: 'action',
      header: 'Balance',
      render: (bill) => {
        const balance = balanceFor(bill, 'totalAmount');
        return balance > 0 && canPayOnline ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-main">{formatCurrency(balance)}</span>
            <Button
              size="sm"
              loading={portalActionLoading && payingKey === `electricity-${bill._id}`}
              disabled={Boolean(payingKey) && payingKey !== `electricity-${bill._id}`}
              onClick={() => startPayment(bill, 'electricity', 'totalAmount')}
              className="bg-gradient-to-r from-orange-500 to-amber-500 text-white"
            >
              Pay online
            </Button>
          </div>
        ) : balance > 0 ? (
          <span className="text-xs text-[var(--text-secondary)]">Contact PG team</span>
        ) : (
          <span className="text-xs text-[var(--text-secondary)]">Settled</span>
        );
      },
    },
  ];

  const paymentColumns = [
    {
      key: 'paymentType',
      header: 'Type',
      render: (payment) => titleCase(payment.paymentType),
    },
    { key: 'paymentDate', header: 'Date', render: (payment) => formatDate(payment.paymentDate) },
    { key: 'paymentMethod', header: 'Method', render: (payment) => titleCase(payment.paymentMethod) },
    { key: 'amount', header: 'Amount', render: (payment) => formatCurrency(payment.amount) },
    {
      key: 'status',
      header: 'Status',
      render: (payment) => <Badge tone={statusTone(payment.status)}>{titleCase(payment.status)}</Badge>,
    },
    {
      key: 'transactionId',
      header: 'Reference',
      render: (payment) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {payment.providerPaymentId || payment.transactionId || '—'}
        </span>
      ),
    },
  ];

  return (
    <TenantPortalLayout
      title="Rent & payments"
      subtitle="Review your rent, electricity bills, and payment history. Pay outstanding balances securely online."
    >
      <div className="space-y-6">
        <div className="flex justify-end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => loadPortal(true)}
            loading={portalLoading}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-main">Monthly rent</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Your rent invoices and remaining balances</p>
          </div>
          <DataTable
            columns={rentColumns}
            data={rents}
            rowKey="_id"
            emptyTitle="No rent records yet"
            emptyDescription="Your rent invoices will appear here once they are added by the PG team."
          />
        </Card>

        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-main">Electricity bills</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Room electricity usage and bill status</p>
          </div>
          <DataTable
            columns={billColumns}
            data={bills}
            rowKey="_id"
            emptyTitle="No electricity bills yet"
            emptyDescription="Your electricity bills will appear here when the PG team generates them."
          />
        </Card>

        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-main">Payment history</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">Online and recorded payments linked to your account</p>
          </div>
          <DataTable
            columns={paymentColumns}
            data={payments}
            rowKey="_id"
            emptyTitle="No payments recorded"
            emptyDescription="Completed and pending payment records will appear here."
          />
        </Card>
      </div>
    </TenantPortalLayout>
  );
}
