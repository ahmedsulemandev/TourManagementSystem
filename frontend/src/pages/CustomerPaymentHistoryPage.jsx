import { useEffect, useState } from 'react';
import { LoaderCircle, RotateCcw } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import { getMyPayments } from '../services/customerPaymentService';
import { getErrorMessage } from '../services/publicService';

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};
const displayAmount = (value) => value === null || value === undefined ? '—' : Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function CustomerPaymentHistoryPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    getMyPayments().then((items) => { if (active) { setPayments(items); setError(''); } })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const retry = () => { setLoading(true); setReload((value) => value + 1); };
  return <><PublicHeader /><main className="customer-payment-page"><div className="customer-payment-wrap"><div className="workspace-page__eyebrow">YOUR ACCOUNT <span /> PAYMENT HISTORY</div><header className="customer-payment-heading"><div><p className="section-kicker"><span /> MOUNTAINMATE JOURNEYS</p><h1>Payment history.</h1><p>View the payment records associated with your bookings.</p></div><button className="admin-tour-refresh-button" type="button" onClick={retry} disabled={loading}><RotateCcw size={15} /> Refresh</button></header>
    {loading ? <div className="workspace-loading customer-payment-state"><LoaderCircle size={19} /> Loading payment history…</div> : error ? <div className="workspace-error customer-payment-state" role="alert"><p>{error}</p><button type="button" onClick={retry}>Try again</button></div> : payments.length === 0 ? <div className="workspace-empty customer-payment-state"><h2>No payment records yet</h2><p>Payment records linked to your bookings will appear here.</p></div> : <div className="customer-payment-list">{payments.map((payment) => <article className="customer-payment-card" key={payment.paymentId}><div className="customer-payment-card__top"><div><p className="section-kicker">PAYMENT #{payment.paymentId}</p><h2>{payment.tour?.tourName || 'Tour'}</h2></div><span className="admin-booking-status">{payment.payStatus || '—'}</span></div><dl><div><dt>Booking</dt><dd>#{payment.bookingId}</dd></div><div><dt>Booking date</dt><dd>{formatDate(payment.booking?.bookingDate)}</dd></div><div><dt>Amount</dt><dd>{displayAmount(payment.amount)}</dd></div><div><dt>Method</dt><dd>{payment.method || '—'}</dd></div><div><dt>Payment date</dt><dd>{formatDate(payment.paymentDate)}</dd></div><div><dt>Booking status</dt><dd>{payment.booking?.status || '—'}</dd></div></dl></article>)}</div>}
  </div></main></>;
}
