import { useEffect, useState } from 'react';
import { Eye, LoaderCircle, Pencil, RotateCcw, Search } from 'lucide-react';
import CustomerDetailsDialog from '../components/CustomerDetailsDialog';
import CustomerFormDialog from '../components/CustomerFormDialog';
import { getErrorMessage } from '../services/publicService';
import { getAdminCustomerById, getAdminCustomers, updateAdminCustomer } from '../services/adminCustomerService';

export default function AdminCustomersPage() {
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [reload, setReload] = useState(0);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [operationError, setOperationError] = useState('');
  const [message, setMessage] = useState('');
  const [detailState, setDetailState] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminCustomers(appliedSearch)
      .then((items) => { if (active) { setCustomers(items); setError(''); } })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedSearch, reload]);

  function refresh() {
    setLoading(true);
    setReload((value) => value + 1);
  }

  function applySearch(event) {
    event.preventDefault();
    setValidationError('');
    setError('');
    setLoading(true);
    setAppliedSearch(search.trim());
  }

  function clearSearch() {
    setSearch('');
    setAppliedSearch('');
    setValidationError('');
    setError('');
    setLoading(true);
  }

  async function openDetails(customer) {
    setDetailState({ customer, loading: true, error: '' });
    try {
      const detail = await getAdminCustomerById(customer.customerId);
      setDetailState({ customer: detail, loading: false, error: '' });
    } catch (requestError) {
      setDetailState({ customer, loading: false, error: getErrorMessage(requestError) });
    }
  }

  function startEditing(customer) {
    setDetailState(null);
    setOperationError('');
    setMessage('');
    setEditingCustomer(customer);
  }

  async function saveCustomer(payload) {
    setSaving(true);
    setOperationError('');
    try {
      const updated = await updateAdminCustomer(editingCustomer.customerId, payload);
      setMessage(updated.customerName + '’s information was updated.');
      setEditingCustomer(null);
      refresh();
    } catch (requestError) {
      setOperationError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="workspace-page admin-customers-page">
      <div className="workspace-page__eyebrow">ADMINISTRATION <span /> CUSTOMER RECORDS</div>
      <header className="admin-tours-heading">
        <div><p className="section-kicker"><span /> MOUNTAINMATE COMMUNITY</p><h1>Customers.</h1><p>Review customer profiles and maintain their contact information.</p></div>
      </header>
      {message && <div className="admin-tours-success" role="status">{message}<button type="button" aria-label="Dismiss message" onClick={() => setMessage('')}>×</button></div>}
      {operationError && !editingCustomer && <div className="form-alert admin-tours-alert" role="alert">{operationError}</div>}

      <section className="admin-tours-filter-panel" aria-label="Search customers">
        <form className="admin-customers-search-form" onSubmit={applySearch}>
          <label className="admin-tour-search" htmlFor="admin-customer-search"><Search size={16} /><input id="admin-customer-search" type="search" maxLength={100} value={search} onChange={(event) => { setSearch(event.target.value); setValidationError(''); }} placeholder="Search by customer ID, name, or email" /></label>
          <button className="admin-tour-filter-button" type="submit">Search</button>
          <button className="admin-tour-clear-button" type="button" onClick={clearSearch}>Clear</button>
        </form>
        {validationError && <p className="admin-customer-validation" role="alert">{validationError}</p>}
      </section>

      <section className="admin-tours-list" aria-labelledby="admin-customers-list-title">
        <div className="admin-tours-list-heading"><div><h2 id="admin-customers-list-title">Customer records</h2><p>{loading ? 'Loading records…' : customers.length + ' ' + (customers.length === 1 ? 'customer' : 'customers')}</p></div><button className="admin-tour-refresh-button" type="button" onClick={refresh} disabled={loading} aria-label="Refresh customer data"><RotateCcw size={15} /> Refresh</button></div>
        {loading ? <div className="workspace-loading"><LoaderCircle size={19} /> Loading customers…</div> : error ? <div className="workspace-error" role="alert"><p>{error}</p><button type="button" onClick={refresh}>Try again</button></div> : customers.length === 0 ? <div className="workspace-empty workspace-empty--panel">No customers match this search.</div> : (
          <div className="workspace-panel workspace-table-panel admin-customers-table-panel">
            <div className="workspace-table-wrap"><table className="workspace-table admin-customers-table"><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>City</th><th>Actions</th></tr></thead><tbody>
              {customers.map((customer) => (
                <tr key={customer.customerId}>
                  <td><strong>{customer.customerName || 'Name not provided'}</strong><small>Customer ID #{customer.customerId}</small></td>
                  <td>{customer.email || '—'}</td>
                  <td>{customer.customerPhone || '—'}</td>
                  <td>{customer.city || '—'}</td>
                  <td><div className="admin-customer-actions"><button type="button" onClick={() => openDetails(customer)} aria-label={'View customer ' + customer.customerId}><Eye size={15} /> Details</button><button type="button" onClick={() => startEditing(customer)} aria-label={'Edit customer ' + customer.customerId}><Pencil size={15} /> Edit</button></div></td>
                </tr>
              ))}
            </tbody></table></div>
          </div>
        )}
      </section>
      {detailState && <CustomerDetailsDialog customer={detailState.customer} loading={detailState.loading} error={detailState.error} onClose={() => setDetailState(null)} onEdit={startEditing} />}
      {editingCustomer && <CustomerFormDialog key={editingCustomer.customerId} customer={editingCustomer} isSaving={saving} error={operationError} onClose={() => { if (!saving) { setEditingCustomer(null); setOperationError(''); } }} onSubmit={saveCustomer} />}
    </div>
  );
}
