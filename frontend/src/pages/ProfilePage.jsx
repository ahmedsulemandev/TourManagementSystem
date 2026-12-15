import { useEffect, useState } from 'react';
import { LoaderCircle, MapPin, Phone, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import PublicHeader from '../components/PublicHeader';
import { getErrorMessage } from '../services/publicService';
import { getCustomerProfile, updateCustomerProfile } from '../services/profileService';

const blankProfile = { customerId: null, customerName: '', customerPhone: '', city: '', email: '' };
const formFromProfile = (profile) => ({
  customerName: profile.customerName || '',
  customerPhone: profile.customerPhone || '',
  city: profile.city || ''
});

export default function ProfilePage() {
  const [profile, setProfile] = useState(blankProfile);
  const [form, setForm] = useState(formFromProfile(blankProfile));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [success, setSuccess] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    getCustomerProfile()
      .then((value) => { if (active) { setProfile(value); setForm(formFromProfile(value)); setError(''); } })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const retry = () => { setLoading(true); setReload((value) => value + 1); };
  const beginEdit = () => { setForm(formFromProfile(profile)); setValidationError(''); setSuccess(''); setEditing(true); };
  const cancelEdit = () => { setForm(formFromProfile(profile)); setValidationError(''); setEditing(false); };

  async function handleSubmit(event) {
    event.preventDefault();
    setValidationError('');
    setError('');
    const customerName = form.customerName.trim();
    const customerPhone = form.customerPhone.trim();
    const city = form.city.trim();
    if (!customerName || [...customerName].length > 50) {
      setValidationError('Name is required and must be at most 50 characters.');
      return;
    }
    if ([...customerPhone].length > 20) {
      setValidationError('Phone must be at most 20 characters.');
      return;
    }
    if ([...city].length > 50) {
      setValidationError('City must be at most 50 characters.');
      return;
    }

    setSaving(true);
    try {
      const result = await updateCustomerProfile({ customerName, customerPhone, city });
      setProfile(result.profile);
      setForm(formFromProfile(result.profile));
      setEditing(false);
      setSuccess(result.message || 'Profile updated successfully.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return <main className="profile-page">
    <PublicHeader />
    <div className="profile-wrap">
      <header className="profile-heading">
        <p className="section-kicker"><span /> YOUR MOUNTAINMATE ACCOUNT</p>
        <h1>Your profile.</h1>
        <p>Keep your traveller details up to date for your MountainMate account.</p>
      </header>

      {success && <div className="profile-success" role="status">{success}</div>}
      {loading ? <div className="profile-state" aria-live="polite"><LoaderCircle size={20} /> Loading your profile…</div> : error && !profile.customerId ? (
        <div className="section-message profile-error" role="alert"><p>{error}</p><button type="button" onClick={retry}>Try again</button></div>
      ) : (
        <section className="profile-panel" aria-labelledby="profile-panel-title">
          <div className="profile-panel__header">
            <div><p className="profile-panel__eyebrow">CUSTOMER PROFILE · #{profile.customerId}</p><h2 id="profile-panel-title">Personal information</h2></div>
            {!editing && <button className="button-primary profile-edit-button" type="button" onClick={beginEdit}>Edit profile</button>}
          </div>
          {error && <div className="form-alert" role="alert">{error}</div>}
          {editing ? (
            <form className="profile-form" onSubmit={handleSubmit} noValidate>
              <label><span>Full name</span><input type="text" autoComplete="name" maxLength={50} required value={form.customerName} onChange={(event) => { setForm((current) => ({ ...current, customerName: event.target.value })); setValidationError(''); }} /></label>
              <label><span>Phone number</span><input type="tel" autoComplete="tel" maxLength={20} value={form.customerPhone} onChange={(event) => { setForm((current) => ({ ...current, customerPhone: event.target.value })); setValidationError(''); }} /></label>
              <label><span>City</span><input type="text" autoComplete="address-level2" maxLength={50} value={form.city} onChange={(event) => { setForm((current) => ({ ...current, city: event.target.value })); setValidationError(''); }} /></label>
              <label className="profile-email-field"><span>Account email · read only</span><input type="email" value={profile.email} readOnly /></label>
              {validationError && <p className="profile-validation" role="alert">{validationError}</p>}
              <div className="profile-form__actions"><button className="button-primary" type="submit" disabled={saving}>{saving ? <><LoaderCircle size={15} /> Saving…</> : 'Save changes'}</button><button className="profile-cancel-button" type="button" onClick={cancelEdit} disabled={saving}>Cancel</button></div>
            </form>
          ) : (
            <dl className="profile-details">
              <div><dt><UserRound size={15} /> Full name</dt><dd>{profile.customerName || 'Not provided'}</dd></div>
              <div><dt>Account email</dt><dd>{profile.email}</dd><small>Email cannot be changed here.</small></div>
              <div><dt><Phone size={15} /> Phone number</dt><dd>{profile.customerPhone || 'Not provided'}</dd></div>
              <div><dt><MapPin size={15} /> City</dt><dd>{profile.city || 'Not provided'}</dd></div>
            </dl>
          )}
        </section>
      )}
    </div>
    <footer className="public-footer"><Link className="public-footer__brand" to="/">Mountain<span>Mate</span></Link><span>Thoughtful journeys across Pakistan.</span><Link to="/my-bookings">My bookings ↑</Link></footer>
  </main>;
}
